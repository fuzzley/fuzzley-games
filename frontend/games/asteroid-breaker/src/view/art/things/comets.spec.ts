import type { ArtFrame } from "@fz/phaser/shapes";
import { drawnIn, frameNamed } from "@fz/phaser/testing/pure";
import { COMET_MARGIN } from "../../../rules/tuning";
import {
  ART_FRAMES,
  ART_PALETTE,
  ART_SCALE,
  ART_SCALES,
  edgeOf,
  reachOf,
} from "../../../testing/art_frames";
import { SLACK, fourPlaces } from "../../../testing/numbers";
import { DARK_PALETTE } from "../../../testing/roles";
import { CHEVRON_LITS, type ChevronLit } from "../../field/warning";
import { energyOf } from "../fx/energy";
import { isFine } from "../rocks/rock_art";
import {
  CHEVRON_HALOS,
  COMET,
  COMET_FRAMES,
  COMET_REACH,
  TAIL_REACH,
  WARNING_REACH,
  cometFrames,
  cometHeadFrame,
  warningFrame,
} from "./comets";

describe("COMET", () => {
  it("is cut as the kit cuts its first comet: its outline and its leading edge", () => {
    expect({
      outline: COMET.outline.map(({ x, y }) => [x, y].map(fourPlaces)),
      edge: COMET.edge.map(({ x, y }) => [x, y].map(fourPlaces)),
    }).toEqual({
      outline: [
        [1.8, 0],
        [-0.0899, -0.8714],
        [-1.0729, -0.4873],
        [-0.66, 0.0419],
        [-1.0345, 0.5632],
        [-0.1676, 0.8717],
      ],
      edge: [
        [0.5716, -0.5664],
        [1.8, 0],
        [0.521, 0.5666],
      ],
    });
  });

  it("faces each of its facets the way the kit's do", () => {
    expect(
      COMET.facets.map(({ facing: { x, y, z } }) => [x, y, z].map(fourPlaces)),
    ).toEqual([
      [0.3075, -0.6669, 0.6787],
      [0.1484, -0.5994, 0.7866],
      [-0.2532, -0.6481, 0.7182],
      [-0.7335, 0.5723, 0.3666],
      [0.2789, 0.6295, 0.7253],
      [0.223, 0.6043, 0.7649],
      [-0.2315, 0.6504, 0.7235],
      [-0.7634, -0.5485, 0.3411],
    ]);
  });
});

describe("the comet's frames", () => {
  /** Returns the comet's frames at a scale, with the fine marks or without. */
  function cometAt(name: string, fine = isFine(ART_SCALE)): ArtFrame {
    return frameNamed(cometFrames(ART_PALETTE, ART_SCALE, fine), name);
  }

  it("keeps its head within the margin it leaves the field by, so it is out of sight as the comet goes", () => {
    expect(COMET_REACH).toBeLessThanOrEqual(COMET_MARGIN);
  });

  it.each(ART_SCALES)(
    "holds its head, its edge, its tail and its warning within their reaches at a unit of $unit, $pixelRatio to a CSS pixel",
    (scale) => {
      const fine = isFine(scale);
      const frames = cometFrames(ART_PALETTE, scale, fine);
      const reaches: readonly (readonly [ArtFrame, number])[] = [
        [cometHeadFrame(ART_PALETTE, scale).ink, COMET_REACH],
        [frameNamed(frames, COMET_FRAMES.edge), COMET_REACH],
        [frameNamed(frames, COMET_FRAMES.tail), TAIL_REACH],
        ...CHEVRON_LITS.map(
          (lit) =>
            [frameNamed(frames, warningFrame(lit)), WARNING_REACH] as const,
        ),
      ];

      const beyond = reaches
        .filter(([frame, reach]) => reachOf(frame) > reach * scale.unit + SLACK)
        .map(([frame]) => frame.name);

      expect(beyond).toEqual([]);
    },
  );

  it("outlines its head in the field's color and cuts it in facets of the danger color, each facing its way in the normal map", () => {
    const { ink, normal } = cometHeadFrame(ART_PALETTE, ART_SCALE);

    expect({
      colors: ink.commands.map(({ color }) => color),
      ways: new Set(normal.commands.slice(2).map(({ color }) => color)).size,
    }).toEqual({
      colors: [
        ART_PALETTE.outline,
        ...COMET.facets.map(() => ART_PALETTE.comet),
      ],
      ways: COMET.facets.length,
    });
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    "draws its leading edge in its energy's middle only as a fine mark, with the fine marks %s: %s",
    (fine, drawn) => {
      const { hot } = energyOf(ART_PALETTE.comet, ART_PALETTE);

      expect(
        drawnIn(cometAt(COMET_FRAMES.edge, fine), "line", hot).length > 0,
      ).toBe(drawn);
    },
  );

  it.each([
    [true, 6],
    [false, 3],
  ])(
    "draws its tail's streaks in its energy's body, and with the fine marks %s, %i speed lines",
    (fine, lines) => {
      const { body, hot } = energyOf(ART_PALETTE.comet, ART_PALETTE);
      const tail = cometAt(COMET_FRAMES.tail, fine);

      expect({
        lines: drawnIn(tail, "line", body).length,
        streaks: drawnIn(tail, "polygon", body).map((command) => command.alpha),
        middle: drawnIn(tail, "polygon", hot).map((command) => command.alpha),
      }).toEqual({
        lines,
        streaks: COMET.tail.flatMap(() => [0.28, 0.4]),
        middle: [0.9],
      });
    },
  );

  it("frames its tail about its own middle, behind the comet's", () => {
    const tail = cometAt(COMET_FRAMES.tail);
    const edge = tail.commands.flatMap(edgeOf);

    const left = Math.min(...edge.map(({ x }) => x));
    const right = tail.width - Math.max(...edge.map(({ x }) => x));

    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  });
});

describe("the comet's warning", () => {
  /** Returns how strongly each of a warning's chevrons shows, from the edge in. */
  function chevronAlphas(lit: ChevronLit, palette = ART_PALETTE): number[] {
    const frame = frameNamed(
      cometFrames(palette, ART_SCALE, true),
      warningFrame(lit),
    );
    return drawnIn(frame, "polygon", palette.comet).map(
      (command) => command.alpha ?? 1,
    );
  }

  it("holds its chevrons still, each fainter than the one before, where motion isn't welcome", () => {
    expect(chevronAlphas(null)).toEqual([1, 0.7, 0.45]);
  });

  it.each([0, 1, 2] as const)(
    "lights its chevron %i whole and the others faint",
    (lit) => {
      expect(chevronAlphas(lit)).toEqual(
        [0, 1, 2].map((i) => (i === lit ? 1 : 0.32)),
      );
    },
  );

  it.each([
    ["dark", DARK_PALETTE, 1],
    ["light", ART_PALETTE, 0],
  ] as const)(
    "draws its lit chevron's middle in its energy's on a %s field: %i",
    (_, palette, middles) => {
      const { hot } = energyOf(palette.comet, palette);
      const frame = frameNamed(
        cometFrames(palette, ART_SCALE, true),
        warningFrame(0),
      );

      expect(drawnIn(frame, "polygon", hot)).toHaveLength(middles);
    },
  );

  it("stands its bar on the edge, half of it off the field", () => {
    const frame = frameNamed(ART_FRAMES, warningFrame(null));
    const middles = drawnIn(frame, "rect", ART_PALETTE.comet).flatMap((bar) =>
      bar.kind === "rect" ? [bar.x + bar.width / 2] : [],
    );

    expect(middles).toEqual([frame.width / 2]);
  });

  it("glows round each chevron while it is lit, as large as it is and where it lies", () => {
    expect(
      ([0, 1, 2] as const).map((lit) => [
        CHEVRON_HALOS[lit].along,
        CHEVRON_HALOS[lit].ahead,
      ]),
    ).toEqual([
      [1.5, 0.95],
      [1.5 * 0.86, 2],
      [1.5 * 0.72, 3.05],
    ]);
  });
});
