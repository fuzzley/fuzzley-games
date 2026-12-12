import type { PaintCommand, Point } from "@fz/phaser/shapes";
import { NARROWEST, TALLEST, WIDEST } from "../../testing/autopilot";
import type { Mark } from "./marks";
import { placeLayers } from "./paint_backdrop";
import { BLEED_CSS_PX, MOST_FLASHES, placeArt } from "./paint_flashes";
import { PLACE_IDS, backdropOf } from "./places";
import { DARK, FRAME, bare, laid } from "./testing/backdrops";

/** A flicker a spec's marks take. */
const FLICKER = { every: 11, after: 4 };

describe("placeArt", () => {
  /** Returns commands moved right and down by a distance, as painted from a corner that far up and left. */
  function movedBy(
    commands: readonly PaintCommand[],
    by: number,
  ): PaintCommand[] {
    const move = ({ x, y }: Point): Point => ({ x: x + by, y: y + by });
    return commands.map((command) => {
      switch (command.kind) {
        case "line":
          return { ...command, from: move(command.from), to: move(command.to) };
        case "polyline":
        case "polygon":
          return { ...command, points: command.points.map(move) };
        case "path":
        case "group":
          throw new Error(`A place's art holds no ${command.kind}.`);
        default:
          return { ...command, ...move(command) };
      }
    });
  }

  it("reaches as far past each edge of the field as a kick and a shake scroll its camera, in whole device pixels", () => {
    const art = placeArt(laid("inner-belt"), DARK, {
      ...FRAME,
      pixelRatio: 1.5,
    });

    expect(art.bleed).toBe(Math.ceil(BLEED_CSS_PX * 1.5));
  });

  it("paints the back opaque, over the field and its bleed: the field's color under all, then the wash and the far stars", () => {
    const art = placeArt(laid("inner-belt"), DARK, FRAME);
    const layers = placeLayers(laid("inner-belt"), DARK, FRAME);
    const { bleed } = art;

    expect(art.back).toEqual([
      {
        kind: "rect",
        x: 0,
        y: 0,
        width: 720 + 2 * bleed,
        height: 400 + 2 * bleed,
        color: DARK.field,
      },
      ...movedBy([...layers.wash, ...layers.far], bleed),
    ]);
  });

  it("paints the nearer stars on a picture of their own, from the field's corner, and the landmark, the air and the vignette before them, over the field and its bleed, with nothing apart", () => {
    const art = placeArt(laid("iron-reach"), DARK, FRAME);
    const layers = placeLayers(laid("iron-reach"), DARK, FRAME);

    expect([art.near, art.front, art.over]).toEqual([
      layers.near,
      movedBy(
        [...layers.landmark, ...layers.air, ...layers.vignette],
        art.bleed,
      ),
      [],
    ]);
  });

  it("paints the Storm's tower and forks in front, and the bank at their foot, the air and the vignette apart, over the field and its bleed", () => {
    const backdrop = laid("storm");
    const foot = backdrop.landmark.slice(-1);
    const layers = placeLayers(backdrop, DARK, FRAME);
    const footLayers = placeLayers(
      { ...backdrop, landmark: foot },
      DARK,
      FRAME,
    );
    const behind = layers.landmark.length - footLayers.landmark.length;

    const art = placeArt(backdrop, DARK, FRAME);

    expect([foot[0]?.kind, art.front, art.over]).toEqual([
      "bank",
      movedBy(layers.landmark.slice(0, behind), art.bleed),
      movedBy(
        [...footLayers.landmark, ...layers.air, ...layers.vignette],
        art.bleed,
      ),
    ]);
  });

  it.each(PLACE_IDS)(
    "lays no billow or face of %s's between its first mark that flickers and its last, so every flash lies behind what stands before the flickers",
    (place) => {
      const { landmark } = laid(place);
      const flickering = landmark.flatMap((mark, i) =>
        "flicker" in mark ? [i] : [],
      );

      const between = landmark.slice(
        flickering[0] ?? 0,
        (flickering.at(-1) ?? -1) + 1,
      );

      expect(
        between.filter(({ kind }) => kind === "bank" || kind === "flat"),
      ).toEqual([]);
    },
  );

  it("paints nothing apart for a place whose flickers flash nothing on the field", () => {
    const fork: Mark = {
      kind: "line",
      points: [
        { x: -20, y: 10 },
        { x: -10, y: 20 },
      ],
      width: 0.1,
      tint: "spark",
      strength: 0.5,
      flicker: FLICKER,
    };
    const face: Mark = {
      kind: "flat",
      points: [
        { x: 18, y: 18 },
        { x: 22, y: 18 },
        { x: 20, y: 22 },
      ],
      light: 0.8,
      tint: "stone",
    };
    const backdrop = bare([fork, face]);
    const layers = placeLayers(backdrop, DARK, FRAME);

    const art = placeArt(backdrop, DARK, FRAME);

    expect([art.front, art.over]).toEqual([
      movedBy([...layers.landmark, ...layers.vignette], art.bleed),
      [],
    ]);
  });

  it.each(["inner-belt", "iron-reach", "endless"] as const)(
    "flashes nothing in %s, where nothing flickers",
    (place) => {
      expect(placeArt(laid(place), DARK, FRAME).flashes).toEqual([]);
    },
  );

  describe("a flash", () => {
    const GLOW: Mark = {
      kind: "soft",
      at: { x: 20, y: 20 },
      rx: 4,
      ry: 2,
      turn: 0,
      tint: "spark",
      strength: 0.25,
      flicker: FLICKER,
    };
    const FORK: Mark = {
      kind: "line",
      points: [
        { x: 19, y: 18 },
        { x: 21, y: 22 },
      ],
      width: 0.16,
      tint: "spark",
      strength: 0.55,
      flicker: FLICKER,
    };
    const OTHER_FORK: Mark = { ...FORK, flicker: { every: 17, after: 9 } };
    const FACE: Mark = {
      kind: "flat",
      points: [
        { x: 18, y: 18 },
        { x: 22, y: 18 },
        { x: 20, y: 22 },
      ],
      light: 0.8,
      tint: "stone",
    };
    const BANK: Mark = {
      kind: "bank",
      billows: [{ at: { x: 20, y: 21 }, rx: 2, ry: 1, turn: 0 }],
      tint: "crystal",
      rim: 0.5,
    };
    const PLACE = bare([FACE, GLOW, FORK, OTHER_FORK, BANK, FACE]);

    it("paints a flicker's marks alone, as much stronger again as at its height", () => {
      const { flashes } = placeArt(PLACE, DARK, FRAME);

      const [flash] = flashes;
      expect(
        flash?.commands.map((command) => [command.kind, command.alpha]),
      ).toEqual([
        ["wash", 0.25 * 0.1 * 1.2],
        ["polyline", 0.55 * 0.16 * 1.2],
      ]);
    });

    it("paints what lies behind the first billow or face after the first flicker in front, and that billow or face on, then the vignette, apart", () => {
      const layers = placeLayers(PLACE, DARK, FRAME);
      const [face, glow, fork, otherFork] = [FACE, GLOW, FORK, OTHER_FORK].map(
        (mark) => placeLayers(bare([mark]), DARK, FRAME).landmark.length,
      );
      const behind = (face ?? 0) + (glow ?? 0) + (fork ?? 0) + (otherFork ?? 0);

      const art = placeArt(PLACE, DARK, FRAME);

      expect([art.front, art.over]).toEqual([
        movedBy(layers.landmark.slice(0, behind), art.bleed),
        movedBy(
          [...layers.landmark.slice(behind), ...layers.vignette],
          art.bleed,
        ),
      ]);
    });

    it("paints only the vignette apart where no billow or face stands before the flickers", () => {
      const backdrop = bare([FACE, GLOW, FORK]);
      const layers = placeLayers(backdrop, DARK, FRAME);

      const art = placeArt(backdrop, DARK, FRAME);

      expect([art.front, art.over]).toEqual([
        movedBy(layers.landmark, art.bleed),
        movedBy(layers.vignette, art.bleed),
      ]);
    });

    it("paints one for each flicker", () => {
      const { flashes } = placeArt(PLACE, DARK, FRAME);

      expect(flashes.map(({ flicker }) => flicker.every)).toEqual([11, 17]);
    });

    it("paints it from its area's corner", () => {
      const [flash] = placeArt(PLACE, DARK, FRAME).flashes;

      const [glow] = flash?.commands ?? [];

      expect(glow && "x" in glow ? [glow.x, glow.y] : []).toEqual([
        200 - (flash?.area.x ?? 0),
        200 - (flash?.area.y ?? 0),
      ]);
    });

    it("flashes each of the Storm's forks over the area it reaches, on the field and its bleed", () => {
      const { flashes, bleed } = placeArt(laid("storm"), DARK, FRAME);

      const outside = flashes.filter(
        ({ area }) =>
          area.x < -bleed ||
          area.y < -bleed ||
          area.x + area.width > FRAME.width + bleed ||
          area.y + area.height > FRAME.height + bleed,
      );

      expect({
        flickers: flashes.map(({ flicker }) => flicker.every),
        outside,
      }).toEqual({ flickers: [11, 17], outside: [] });
    });
  });

  it.each([
    ["the widest", WIDEST],
    ["the tallest", TALLEST],
    ["the narrowest", NARROWEST],
  ])(
    "paints no more flashes than the most, the Storm's, on %s field",
    (_shape, torus) => {
      const counts = PLACE_IDS.map(
        (place) =>
          placeArt(
            backdropOf({ place, torus, seed: 7, constellation: null }),
            DARK,
            {
              unit: 10,
              pixelRatio: 1,
              width: torus.width * 10,
              height: torus.height * 10,
            },
          ).flashes.length,
      );

      expect(Math.max(...counts)).toBe(MOST_FLASHES);
    },
  );

  it("flashes nothing of a flicker whose marks lie off the field", () => {
    const fork: Mark = {
      kind: "line",
      points: [
        { x: -20, y: 10 },
        { x: -10, y: 20 },
      ],
      width: 0.1,
      tint: "spark",
      strength: 0.5,
      flicker: FLICKER,
    };

    expect(placeArt(bare([fork]), DARK, FRAME).flashes).toEqual([]);
  });

  it("flashes a glow at the field's edge no further past it than the bleed", () => {
    const glow: Mark = {
      kind: "soft",
      at: { x: 0, y: 20 },
      rx: 4,
      ry: 2,
      turn: 0,
      tint: "spark",
      strength: 0.25,
      flicker: FLICKER,
    };

    const { flashes, bleed } = placeArt(bare([glow]), DARK, FRAME);

    expect(flashes[0]?.area.x).toBe(-bleed);
  });

  it("flashes a soft glow over the area its turned bounds reach", () => {
    const glow: Mark = {
      kind: "soft",
      at: { x: 20, y: 20 },
      rx: 4,
      ry: 2,
      turn: Math.PI / 2,
      tint: "spark",
      strength: 0.25,
      flicker: FLICKER,
    };

    const [flash] = placeArt(bare([glow]), DARK, FRAME).flashes;

    expect(flash?.area).toEqual({ x: 178, y: 158, width: 44, height: 84 });
  });
});
