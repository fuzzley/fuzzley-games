import { viewport } from "@fz/phaser/testing/pure";
import { type Field, layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { allOf, builtField, eventOf, placeOf } from "../../testing/built_field";
import { PINNED_FEEL } from "../feel";
import { FieldDrawing } from "./field_drawing";
import type { FuzzballDraw } from "./frame";
import { layoutOf } from "./layout";

/** A sky of 20 device pixels a width. */
const LAYOUT = layoutOf(viewport(440, 284, 1));

/** A feel in which no one breathes, so what else moves them stands alone. */
const BREATHLESS = { ...PINNED_FEEL, breath: 0 };

/** Returns the fuzzballs drawn of a field, a share of the way to its next step. */
function fuzzballsOf(field: Field, alpha: number): readonly FuzzballDraw[] {
  const { fuzzballs } = new FieldDrawing().draw(
    { field, alpha, playMs: 0 },
    LAYOUT,
    PINNED_FEEL,
  );
  return allOf(fuzzballs);
}

describe("FieldDrawing", () => {
  it("draws you and every sleeper of the flock, each at a depth of its own", () => {
    const field = layOut(1, "normal", PINNED_TUNING);

    const drawn = fuzzballsOf(field, 0);

    expect(drawn).toHaveLength(1 + (field.flock?.sleepers.length ?? 0));
    expect(new Set(drawn.map(({ depth }) => depth)).size).toBe(drawn.length);
  });

  it("draws each frame over the last, not on top of it", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    const drawing = new FieldDrawing();
    const { count } = drawing.draw(
      { field, alpha: 0, playMs: 0 },
      LAYOUT,
      PINNED_FEEL,
    ).fuzzballs;

    const next = drawing.draw(
      { field, alpha: 0, playMs: 16 },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(next.fuzzballs.count).toBe(count);
  });

  it("draws you awake in the middle of the rug, half a width up from the sky's foot", () => {
    const [you] = fuzzballsOf(layOut(1, "normal", PINNED_TUNING), 0);

    expect(you).toMatchObject({
      x: LAYOUT.x + LAYOUT.width / 2,
      y: LAYOUT.y + LAYOUT.height - LAYOUT.cell / 2,
      body: "you-0",
      eyes: "eyes-rest",
    });
  });

  it("draws a thing between its last place and its place", () => {
    const field = builtField({ you: { lastX: 2, x: 4 } });

    const [you] = fuzzballsOf(field, 0.25);

    expect(you?.x).toBe(LAYOUT.x + 2.5 * LAYOUT.cell);
  });

  it("draws those on the rug under you, you under the flock, and the flock under those falling", () => {
    const field = builtField({
      rug: [{ x: 2, kind: "deep" }],
      sleepers: [{ x: 4, y: 9, kind: "yawner" }],
      tumblers: [{ x: 5, y: 9, kind: "tumbler" }],
    });

    const drawn = fuzzballsOf(field, 1);

    expect(drawn.map(({ body }) => body)).toEqual([
      "deep-rest",
      "you-0",
      "yawner-rest",
      "tumbler-rest",
    ]);
  });

  describe("as you slide from one frame to the next", () => {
    const sliding = builtField({ you: { lastX: 4, x: 4.1 } });

    /** Returns how far you are turned at a moment of play. */
    function turnAt(drawing: FieldDrawing, field: Field, ms: number): number {
      const { fuzzballs } = drawing.draw(
        { field, alpha: 1, playMs: ms },
        LAYOUT,
        PINNED_FEEL,
      );
      return fuzzballs.at(0).turn;
    }

    it("brings you to a lean over a few frames", () => {
      const drawing = new FieldDrawing();
      turnAt(drawing, builtField(), 0);

      const soon = turnAt(drawing, sliding, 16);
      const later = turnAt(drawing, sliding, 200);

      expect(soon).toBeGreaterThan(0);
      expect(later).toBeGreaterThan(2 * soon);
    });

    it("stands you upright at once as another game comes on the board", () => {
      const drawing = new FieldDrawing();
      turnAt(drawing, sliding, 200);

      drawing.forget();

      expect(turnAt(drawing, builtField(), 0)).toBe(0);
    });
  });

  describe("at the end of a game", () => {
    const over = eventOf((events) => {
      events.add("over", 1200);
    });
    const field = builtField({
      over: true,
      sleepers: [{ x: 4, y: 1.45 }],
    });

    /** Returns how high you and the flock's sleeper are drawn at a moment of play, and how tall. */
    function lieAt(drawing: FieldDrawing, playMs: number): readonly number[][] {
      const { fuzzballs } = drawing.draw(
        { field, alpha: 1, playMs },
        LAYOUT,
        BREATHLESS,
      );
      return allOf(fuzzballs).map((drawn) => [
        placeOf(LAYOUT, drawn).y,
        Number(drawn.scaleY.toFixed(3)),
      ]);
    }

    it("settles the flock on the rug and nods you off from the moment it hears of it", () => {
      const drawing = new FieldDrawing();
      drawing.hear(over, 5000);

      const lands = lieAt(drawing, 5000);
      const settled = lieAt(drawing, 5800);

      expect(lands).toEqual([
        [0.5, 1],
        [1.45, 0.93],
      ]);
      expect(settled).toEqual([
        [0.5, 0.9],
        [1.33, 0.9],
      ]);
    });

    it("draws it settled where the game was over before it came on the board", () => {
      const drawing = new FieldDrawing();
      drawing.hear(over, 5000);
      drawing.forget();

      expect(lieAt(drawing, 5000)).toEqual([
        [0.5, 0.9],
        [1.33, 0.9],
      ]);
    });
  });

  it("leans a napper away from you as you push it", () => {
    const field = builtField({ you: { x: 3 }, rug: [{ x: 4, pushed: 30 }] });

    const [napper] = fuzzballsOf(field, 1);

    expect(napper?.turn).toBeGreaterThan(0);
  });

  it("turns a tumbler as it falls", () => {
    const field = builtField({ tumblers: [{ x: 4, y: 6, steps: 20 }] });

    const [, tumbler] = fuzzballsOf(field, 1);

    expect(tumbler?.turn).toBeGreaterThan(0);
  });

  it("draws every yawn and every spark in the air", () => {
    const field = builtField({
      yawns: [
        { x: 2, y: 6 },
        { x: 7, y: 3 },
      ],
      sparks: [{ x: 4, y: 5 }],
    });

    const { yawns, sparks } = new FieldDrawing().draw(
      { field, alpha: 1, playMs: 0 },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(allOf(yawns).map((yawn) => placeOf(LAYOUT, yawn))).toEqual([
      { x: 2, y: 6 },
      { x: 7, y: 3 },
    ]);
    expect(allOf(sparks).map((spark) => placeOf(LAYOUT, spark))).toEqual([
      { x: 4, y: 5 },
    ]);
  });

  it("plays out what it hears, over everything on the field, until another game comes on", () => {
    const field = builtField({ tumblers: [{ x: 5, y: 9 }] });
    const drawing = new FieldDrawing();
    /** Returns the bodies drawn, the undermost first. */
    const bodies = (): readonly string[] =>
      allOf(
        drawing.draw({ field, alpha: 1, playMs: 900 }, LAYOUT, PINNED_FEEL)
          .fuzzballs,
      ).map(({ body }) => body);
    const wake = eventOf((events) => {
      events.addWake({ x: 4, y: 9 }, "deep", 100, "spark");
    });

    drawing.hear(wake, 900);
    const heard = bodies();
    drawing.forget();
    const forgotten = bodies();

    expect(heard).toEqual(["you-0", "tumbler-rest", "deep-woken"]);
    expect(forgotten).toEqual(["you-0", "tumbler-rest"]);
  });

  it("poses each sleeper of the flock by what it does, at its own place", () => {
    const field = builtField({
      sleepers: [
        { x: 4, y: 9, kind: "deep", stirring: true },
        { x: 5, y: 9, kind: "light", rocking: 5 },
      ],
    });

    const [, stirring, rocking] = fuzzballsOf(field, 1);

    expect(stirring).toMatchObject({ body: "deep-raised", eyes: "eyes-peek" });
    expect(rocking).toMatchObject({ body: "light-rest", eyes: "eyes-blink" });
    expect(rocking?.turn).not.toBe(0);
    const places = [stirring, rocking].map((drawn) =>
      drawn ? placeOf(LAYOUT, drawn) : null,
    );
    expect(places).toEqual([
      { x: 4, y: 9 },
      { x: 5, y: 9 },
    ]);
  });
});
