import type { PaintCommand, WashCommand } from "@fz/phaser/shapes";
import { FIELD_ROLES } from "../../app/board/field_roles";
import { PALETTES } from "../../testing/roles";
import { CONSTELLATION } from "../art/ship/pilot_art";
import { beltPalette } from "../colors/palette";
import { starCount } from "../field/specks";
import { type PlaceColors, hardOther, placeColors, starColor } from "./colors";
import type { Mark } from "./marks";
import { FINE_FROM, type PlaceFrame, placeLayers } from "./paint_backdrop";
import type { Backdrop } from "./places";
import { DARK, FRAME, WIDE, bare, laid } from "./testing/backdrops";

/** What a light palette's places are mixed from: Classic felt's. */
const LIGHT = placeColors(
  beltPalette(PALETTES.rolesIn("classic", FIELD_ROLES), "light"),
);

/** Returns a place's landmark painted alone. */
function landmarkOf(
  backdrop: Backdrop,
  colors: PlaceColors = DARK,
  frame: PlaceFrame = FRAME,
): readonly PaintCommand[] {
  return placeLayers(backdrop, colors, frame).landmark;
}

/** Returns the commands of a kind among some. */
function ofKind<Kind extends PaintCommand["kind"]>(
  commands: readonly PaintCommand[],
  kind: Kind,
): Extract<PaintCommand, { kind: Kind }>[] {
  return commands.filter(
    (command): command is Extract<PaintCommand, { kind: Kind }> =>
      command.kind === kind,
  );
}

describe("placeLayers", () => {
  it("paints a far star for each the field shows, at its place", () => {
    const backdrop = laid("inner-belt");

    const { far } = placeLayers(backdrop, DARK, FRAME);

    const [first] = backdrop.stars.far;
    expect([far.length, far[0]]).toEqual([
      starCount("far", WIDE),
      expect.objectContaining({
        kind: "circle",
        x: (first?.x ?? 0) * 720,
        y: (first?.y ?? 0) * 400,
        color: starColor("far", "stone", DARK),
      }),
    ]);
  });

  it("paints each star at least as wide as a pixel can show, by the CSS pixel", () => {
    const tiny = { x: 0.5, y: 0.5, r: 0.01, shine: 0.5 };
    const frame = { ...FRAME, pixelRatio: 2 };

    const { far, near } = placeLayers(
      bare([], { far: [tiny], mid: [tiny] }),
      DARK,
      frame,
    );

    expect(
      [far, near].map((stars) => ofKind(stars, "circle")[0]?.radius),
    ).toEqual([0.55 * 2, 0.8 * 2]);
  });

  it.each([
    ["faintest", 0.1, 0.62],
    ["middling", 0.5, 0.82],
    ["brightest", 0.9, 1],
  ])(
    "paints a star among its depth's %s as strongly",
    (_name, shine, alpha) => {
      const star = { x: 0.5, y: 0.5, r: 0.12, shine };

      const { near } = placeLayers(bare([], { mid: [star] }), DARK, FRAME);

      expect(near).toEqual([
        expect.objectContaining({ kind: "circle", alpha }),
      ]);
    },
  );

  it("paints a bright star whole, in a round halo that fades to nothing", () => {
    const star = { x: 0.5, y: 0.5, r: 0.15, shine: 0 };

    const { near } = placeLayers(bare([], { bright: [star] }), LIGHT, FRAME);

    expect(near).toEqual([
      expect.objectContaining({
        kind: "wash",
        x: 360,
        y: 200,
        radiusX: 4.5,
        radiusY: 4.5,
        alpha: 0.3,
      }),
      expect.objectContaining({ kind: "circle", radius: 1.5, alpha: 1 }),
    ]);
  });

  it("paints a nearer star again past each edge it crosses, so the picture tiles as the field wraps", () => {
    const star = { x: 0.001, y: 0.999, r: 0.12, shine: 0.9 };

    const { near } = placeLayers(bare([], { mid: [star] }), DARK, FRAME);

    expect(
      ofKind(near, "circle").map(({ x, y }) => [
        Math.round(x * 100) / 100,
        Math.round(y * 100) / 100,
      ]),
    ).toEqual([
      [0.72, 399.6],
      [0.72, -0.4],
      [720.72, 399.6],
      [720.72, -0.4],
    ]);
  });

  it("paints a far star once, as the far stars never move", () => {
    const star = { x: 0.001, y: 0.999, r: 0.08, shine: 0.9 };

    const { far } = placeLayers(bare([], { far: [star] }), DARK, FRAME);

    expect(far).toHaveLength(1);
  });

  it("paints the wash's pool behind the landmark's shade in a dark palette, and behind its lit side in a light one", () => {
    const backdrop = laid("inner-belt");
    const [shade, lit] = backdrop.wash;

    const [dark, light] = [DARK, LIGHT].map(
      (colors) => placeLayers(backdrop, colors, FRAME).wash,
    );

    expect([dark?.length, dark?.[0], light?.length, light?.[0]]).toEqual([
      backdrop.wash.length - 1,
      expect.objectContaining({ x: (shade?.at.x ?? 0) * 10 }),
      backdrop.wash.length - 1,
      expect.objectContaining({ x: (lit?.at.x ?? 0) * 10 }),
    ]);
  });

  it("paints a soft shape as a wash of its tint, a bell from its middle, at its share of its layer's limit", () => {
    const glow: Mark = {
      kind: "soft",
      at: { x: 10, y: 5 },
      rx: 3,
      ry: 2,
      turn: 0.5,
      tint: "ice",
      strength: 0.5,
    };

    const [wash] = ofKind(landmarkOf(bare([glow])), "wash");

    expect(wash).toEqual({
      kind: "wash",
      x: 100,
      y: 50,
      radiusX: 30,
      radiusY: 20,
      turn: 0.5,
      alpha: 0.05,
      stops: [
        [0, 1],
        [0.15, 0.94],
        [0.3, 0.78],
        [0.45, 0.57],
        [0.6, 0.35],
        [0.75, 0.16],
        [0.88, 0.05],
        [1, 0],
      ].map(([at, alpha]) => ({ at, color: DARK.rocks.ice, alpha })),
    });
  });

  it("holds a mote to the small marks' limit", () => {
    const mote: Mark = {
      kind: "soft",
      at: { x: 10, y: 5 },
      rx: 0.3,
      ry: 0.3,
      turn: 0,
      tint: "stone",
      strength: 0.5,
      small: true,
    };

    expect(landmarkOf(bare([mote]))).toEqual([
      expect.objectContaining({ alpha: 0.13 }),
    ]);
  });

  it("paints a face of a landmark in its tone under the light, with a seam in its own color round it", () => {
    const face: Mark = {
      kind: "flat",
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
      light: 0.9,
      tint: "stone",
    };

    const [polygon, seam] = landmarkOf(bare([face]));

    expect([polygon?.kind, seam?.kind, seam]).toEqual([
      "polygon",
      "polyline",
      expect.objectContaining({
        color: polygon && "color" in polygon ? polygon.color : 0,
        width: 0.5,
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
          { x: 0, y: 10 },
          { x: 0, y: 0 },
        ],
      }),
    ]);
  });

  it("paints a filing as a face alone, held to the small marks' limit", () => {
    const filing: Mark = {
      kind: "flat",
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
      light: 0.9,
      tint: "iron",
      small: true,
    };

    expect(landmarkOf(bare([filing])).map(({ kind }) => kind)).toEqual([
      "polygon",
    ]);
  });

  it("paints a line in the hard ink at its share of the lines' limit, no thinner than a pixel can show", () => {
    const line: Mark = {
      kind: "line",
      points: [
        { x: 0, y: 0 },
        { x: 4, y: 3 },
      ],
      width: 0.01,
      tint: "muted",
      strength: 0.5,
    };

    expect(landmarkOf(bare([line]))).toEqual([
      expect.objectContaining({
        kind: "polyline",
        color: hardOther("muted", DARK),
        width: 0.6,
        alpha: 0.08,
      }),
    ]);
  });

  it("holds a line to half its color at most", () => {
    const line: Mark = {
      kind: "line",
      points: [
        { x: 0, y: 0 },
        { x: 4, y: 3 },
      ],
      width: 0.1,
      tint: "muted",
      strength: 9,
    };

    expect(landmarkOf(bare([line]))).toEqual([
      expect.objectContaining({ alpha: 0.5 }),
    ]);
  });

  it("leaves a landmark's fine marks out where a unit is too few CSS pixels to show them", () => {
    const fine: Mark = {
      kind: "line",
      points: [
        { x: 0, y: 0 },
        { x: 4, y: 3 },
      ],
      width: 0.1,
      tint: "muted",
      strength: 0.5,
      fine: true,
    };
    const coarse = { ...FRAME, unit: 2 * (FINE_FROM - 0.5), pixelRatio: 2 };
    const sharp = { ...FRAME, unit: 2 * FINE_FROM, pixelRatio: 2 };

    expect([
      landmarkOf(bare([fine]), DARK, coarse).length,
      landmarkOf(bare([fine]), DARK, sharp).length,
    ]).toEqual([0, 1]);
  });

  it("paints a landmark's speck as a star of its depth", () => {
    const speck: Mark = {
      kind: "speck",
      at: { x: 1, y: 2 },
      r: 0.15,
      depth: "mid",
    };

    expect(landmarkOf(bare([speck]))).toEqual([
      {
        kind: "circle",
        x: 10,
        y: 20,
        radius: 1.5,
        color: starColor("mid", "volatile", DARK),
      },
    ]);
  });

  it("paints a streak of wind as a long, thin wash that fades to its ends, at its share of the lines' limit", () => {
    const streak: Mark = {
      kind: "streak",
      at: { x: 10, y: 10 },
      length: 12,
      width: 0.1,
      turn: -0.2,
      tint: "text",
      strength: 0.5,
    };

    expect(landmarkOf(bare([streak]))).toEqual([
      expect.objectContaining({
        kind: "wash",
        x: 100,
        y: 100,
        radiusX: 60,
        radiusY: 1,
        turn: -0.2,
        alpha: 0.08,
      }),
    ]);
  });

  describe("a bank of cloud", () => {
    const BANK: Mark = {
      kind: "bank",
      billows: [
        { at: { x: 10, y: 10 }, rx: 4, ry: 3, turn: 0 },
        { at: { x: 14, y: 12 }, rx: 4, ry: 3, turn: 0.1 },
      ],
      tint: "crystal",
      rim: 0.5,
    };

    /** Returns where each wash of a bank lies, in device pixels. */
    function middles(colors: PlaceColors): number[][] {
      return ofKind(landmarkOf(bare([BANK]), colors), "wash").map(
        ({ x, y }: WashCommand) =>
          [x, y].map((at) => Math.round(at * 100) / 100),
      );
    }

    it("paints each billow in a dark palette as a rim toward the light, then its body over it", () => {
      expect(middles(DARK)).toEqual([
        [95, 95],
        [100, 100],
        [135, 115],
        [140, 120],
      ]);
    });

    it("paints a light palette's under a shade, each a rim away from the light, then its body", () => {
      expect(middles(LIGHT)).toEqual([
        [117, 117],
        [157, 137],
        [107.5, 107.5],
        [100, 100],
        [147.5, 127.5],
        [140, 120],
      ]);
    });

    it("paints each rim and each shade whole, in one flat color, so where they cross they never add up", () => {
      const washes = ofKind(landmarkOf(bare([BANK]), LIGHT), "wash");

      expect(washes.map(({ alpha }) => alpha)).toEqual(
        washes.map(() => undefined),
      );
    });
  });

  it("darkens each edge toward the page in a dark palette", () => {
    const { vignette } = placeLayers(laid("storm"), DARK, FRAME);

    expect(vignette).toEqual([
      expect.objectContaining({ x: 360, y: 0, radiusY: 72, alpha: 0.3 }),
      expect.objectContaining({ x: 360, y: 400, radiusY: 72 }),
      expect.objectContaining({ x: 0, y: 200, radiusX: 72 }),
      expect.objectContaining({ x: 720, y: 200, radiusX: 72 }),
    ]);
  });

  it("tints each edge faintly with the place's own in a light palette", () => {
    const [top] = ofKind(
      placeLayers(laid("storm"), LIGHT, FRAME).vignette,
      "wash",
    );

    expect([top?.alpha, top?.stops[0]]).toEqual([
      0.6 * 0.05,
      { at: 0, color: LIGHT.rocks.crystal, alpha: 1 },
    ]);
  });

  it("paints Endless's constellation over its band", () => {
    const [without, laidWith] = [laid("endless"), laid("endless", true)].map(
      (backdrop) => landmarkOf(backdrop),
    );

    expect((laidWith?.length ?? 0) - (without?.length ?? 0)).toBe(
      1 + CONSTELLATION.specks.length + CONSTELLATION.eyes.length,
    );
  });
});
