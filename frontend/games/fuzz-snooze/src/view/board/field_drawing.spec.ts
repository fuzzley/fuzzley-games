import type { FieldEvent } from "../../rules/field/events";
import { type Field, layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { allOf, builtField, eventOf, placeOf } from "../../testing/built_field";
import { type Feel, PINNED_FEEL } from "../feel";
import { BREATHLESS, LAYOUT } from "../testing/layout_and_feel";
import { FieldDrawing } from "./field_drawing";
import type { FuzzballDraw } from "./frame";

/** A feel in which no one breathes or sways as it floats off, so where each is drawn is told by where it lies. */
const STILL: Feel = { ...BREATHLESS, floatSway: 0 };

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
  it("draws you and every sleeper of the flock", () => {
    const field = layOut(1, "normal", PINNED_TUNING);

    const drawn = fuzzballsOf(field, 0);

    expect(drawn).toHaveLength(1 + (field.flock?.sleepers.length ?? 0));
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

  describe("as a tumbler lands where there is no room", () => {
    const FALLING = builtField({ tumblers: [{ x: 4, y: 0.6 }] });
    const LYING = builtField({ rug: [{ x: 6 }] });
    const LAND = eventOf((events) => {
      events.addSleeper("land", { x: 6, y: 0.5 }, "tumbler");
    });

    /** Returns a field's drawing that has drawn a tumbler over you at a second into the play, and then heard it land 2 widths aside. */
    function landed(): FieldDrawing {
      const drawing = new FieldDrawing();
      drawing.draw({ field: FALLING, alpha: 1, playMs: 1000 }, LAYOUT, STILL);
      drawing.hear(LAND, 1016);
      return drawing;
    }

    /** Returns a wake, for no points, at a height over where the tumbler comes to lie. */
    function wakeAt(y: number): FieldEvent {
      return eventOf((events) => {
        events.addWake({ x: 6, y }, "tumbler", 0, null);
      });
    }

    /** Returns the fuzzballs drawn at a moment of play, the undermost first. */
    function drawnAt(
      drawing: FieldDrawing,
      field: Field,
      playMs: number,
    ): readonly FuzzballDraw[] {
      return allOf(
        drawing.draw({ field, alpha: 1, playMs }, LAYOUT, STILL).fuzzballs,
      );
    }

    /** Returns how far across the field's one sleeper is drawn at a moment of play. */
    function sleeperAt(
      drawing: FieldDrawing,
      field: Field,
      playMs: number,
    ): number | undefined {
      const sleeper = drawnAt(drawing, field, playMs).find(
        ({ body }) => body !== "you-0",
      );
      return sleeper && placeOf(LAYOUT, sleeper).x;
    }

    it("brings it over to its place", () => {
      const drawing = landed();

      const come = [1030, 1075, 1150].map((ms) =>
        sleeperAt(drawing, LYING, ms),
      );

      expect(come).toEqual([4.976, 5.75, 6]);
    });

    it("brings it over as it floats off too, where the next step wakes it", () => {
      const drawing = landed();
      drawing.hear(wakeAt(0.5), 1033);

      const come = [1045, 1075, 1150].map((ms) =>
        sleeperAt(drawing, builtField(), ms),
      );

      expect(come).toEqual([5.314, 5.75, 6]);
    });

    it("keeps it over you, as while it fell, until it is in its place", () => {
      const drawing = landed();

      const orders = [1030, 1150].map((ms) =>
        drawnAt(drawing, LYING, ms).map(({ body }) => body),
      );

      expect(orders).toEqual([
        ["you-0", "light-rest"],
        ["light-rest", "you-0"],
      ]);
    });

    it("floats off one that woke just before from where it lay, not from where this one fell", () => {
      const drawing = new FieldDrawing();
      drawnAt(drawing, FALLING, 1000);
      drawing.hear(wakeAt(0.5), 1016);
      drawing.hear(LAND, 1016);

      expect(sleeperAt(drawing, builtField(), 1030)).toBe(6);
    });

    it("floats off a sleeper of the flock from its own place, straight over where this one lies", () => {
      const drawing = landed();
      drawing.hear(wakeAt(7), 1016);

      const [, woken] = drawnAt(drawing, builtField(), 1030);

      expect(woken && placeOf(LAYOUT, woken)).toEqual({ x: 6, y: 7 });
    });

    it("spreads its ring where it comes to lie", () => {
      const { rings } = landed().draw(
        { field: LYING, alpha: 1, playMs: 1016 },
        LAYOUT,
        STILL,
      );

      expect(allOf(rings).map((ring) => placeOf(LAYOUT, ring))).toEqual([
        { x: 6, y: 0.5 },
      ]);
    });

    it("draws it in its place at once in another game on the board", () => {
      const drawing = landed();

      drawing.forget();

      expect(sleeperAt(drawing, LYING, 1016)).toBe(6);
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
        { x: 4, y: 9, kind: "deep", stirring: true, sparks: 1 },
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
