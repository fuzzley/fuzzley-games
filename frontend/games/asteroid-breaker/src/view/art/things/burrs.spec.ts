import type { ArtFrame, ArtScale, Point } from "@fz/phaser/shapes";
import { billionths, drawnIn, frameNamed } from "@fz/phaser/testing/pure";
import { BURR_RADIUS, MOST_CLINGING } from "../../../rules/tuning";
import {
  ART_PALETTE,
  ART_SCALE,
  ART_SCALES,
  edgeOf,
  reachOf,
} from "../../../testing/art_frames";
import { SLACK } from "../../../testing/numbers";
import { DARK_PALETTE } from "../../../testing/roles";
import { mixTone } from "../../colors/tones";
import { bakedScale } from "../shapes";
import {
  BURR_FRAMES,
  BURR_HOLDS,
  BURR_REACH,
  CLINGING_SHARE,
  burrFrames,
  burrGlintAt,
  burrInk,
  isBarbed,
  isGlinted,
  makeBurr,
} from "./burrs";
import { WHITE } from "./testing/things_art";

describe("BURR_HOLDS", () => {
  it("gives the pod a hold for each burr that may cling at once", () => {
    expect(BURR_HOLDS).toHaveLength(MOST_CLINGING);
  });
});

describe("makeBurr", () => {
  const burr = makeBurr(1);

  it("cuts a seed of fourteen corners with six thorns, each six corners, its barb among them", () => {
    expect({
      seed: burr.core.length,
      thorns: burr.spines.map((spine) => spine.length),
    }).toEqual({ seed: 14, thorns: [6, 6, 6, 6, 6, 6] });
  });

  it("reaches all the way with its first thorn and no further with the rest, each longer than the seed is wide", () => {
    const reaches = burr.spines.map((spine) =>
      Math.max(...spine.map(({ x, y }) => Math.hypot(x, y))),
    );
    const seed = Math.max(...burr.core.map(({ x, y }) => Math.hypot(x, y)));

    expect({
      first: billionths(reaches[0] ?? 0),
      furthest: billionths(Math.max(...reaches)),
      shortest: Math.min(...reaches) > 2 * seed,
    }).toEqual({ first: 1, furthest: 1, shortest: true });
  });

  it("cuts the same burr from the same seed", () => {
    expect(makeBurr(1)).toEqual(burr);
  });

  // The kit's `makeBurr(1)` gives these points.
  it("cuts the kit's burr from the kit's seed: a thorn's tip, a barb and the seed's corners either side", () => {
    expect({
      tip: burr.spines[0]?.[2],
      barb: burr.spines[3]?.[3],
      first: burr.core[0],
      halfway: burr.core[7] && {
        x: burr.core[7].x,
        y: billionths(burr.core[7].y),
      },
    }).toEqual({
      tip: { x: -0.8657175758801449, y: -0.5005327949417557 },
      barb: { x: 0.30865684154802503, y: 0.5387740812627347 },
      first: { x: 0.3084875971660949, y: 0 },
      halfway: { x: -0.3150379340257496, y: 0 },
    });
  });

  it("cuts another burr from another seed", () => {
    expect(makeBurr(2)).not.toEqual(burr);
  });
});

describe("the burr's frames", () => {
  /** Returns how many corners each thorn of a burr's frame has, by the polygons in its ink. */
  function thornCorners(
    frame: ArtFrame,
    palette = ART_PALETTE,
  ): readonly number[] {
    return drawnIn(frame, "polygon", burrInk(palette)).map((thorn) =>
      thorn.kind === "polygon" ? thorn.points.length : 0,
    );
  }

  it.each(ART_SCALES)(
    "holds a burr adrift and each clinging, barbed and bare, within its reach at a unit of $unit, $pixelRatio to a CSS pixel",
    (scale) => {
      const frames = burrFrames(ART_PALETTE, scale);
      const names = [
        BURR_FRAMES.adrift,
        BURR_FRAMES.bare,
        ...BURR_HOLDS.flatMap(({ frame, bareFrame }) => [frame, bareFrame]),
      ];

      const beyond = names.filter(
        (name) =>
          reachOf(frameNamed(frames, name)) > BURR_REACH * scale.unit + SLACK,
      );

      expect(beyond).toEqual([]);
    },
  );

  it.each(ART_SCALES)(
    "draws a burr adrift and each clinging both barbed and bare at a unit of $unit, $pixelRatio to a CSS pixel",
    (scale) => {
      const frames = burrFrames(ART_PALETTE, scale);
      const corners = (name: string): readonly number[] =>
        thornCorners(frameNamed(frames, name));

      expect({
        adrift: [corners(BURR_FRAMES.adrift), corners(BURR_FRAMES.bare)],
        clinging: BURR_HOLDS.map(({ frame, bareFrame }) => [
          corners(frame),
          corners(bareFrame),
        ]),
      }).toEqual({
        adrift: [Array(6).fill(6), Array(6).fill(5)],
        clinging: BURR_HOLDS.map(() => [Array(6).fill(6), Array(6).fill(5)]),
      });
    },
  );

  it.each([BURR_FRAMES.glint, BURR_FRAMES.clingingGlint])(
    "draws %s at every scale, for the scene to show where the field is large enough",
    (name) => {
      expect(
        ART_SCALES.map(
          (scale) =>
            frameNamed(burrFrames(ART_PALETTE, scale), name).commands.length,
        ),
      ).toEqual(ART_SCALES.map(() => 1));
    },
  );

  // A burr adrift reaches 0.6 of a unit, and one clinging 0.492: 6.5 CSS px
  // at 10.83 and 13.21, and 7 at 11.67 and 14.23.
  it.each([
    ["adrift", 1, 10.8, false, false],
    ["adrift", 1, 10.9, true, false],
    ["adrift", 1, 11.7, true, true],
    ["clinging", CLINGING_SHARE, 13.2, false, false],
    ["clinging", CLINGING_SHARE, 13.3, true, false],
    ["clinging", CLINGING_SHARE, 14.3, true, true],
  ] as const)(
    "barbs a burr %s from 6.5 CSS px across its reach, and shows its glint from 7, at a unit of %s CSS px: %s, %s",
    (_, share, unit, barbed, glinted) => {
      const scales = [
        { unit, pixelRatio: 1 },
        { unit: 3 * unit, pixelRatio: 3 },
      ];

      expect(
        scales.map((scale) => [
          isBarbed(scale, share),
          isGlinted(scale, share),
        ]),
      ).toEqual(scales.map(() => [barbed, glinted]));
    },
  );

  // A field's own unit outgrows the atlas's, which is capped: at 3 to a CSS
  // pixel, a unit of 45 is a burr adrift 9 CSS px across its reach, though
  // the atlas draws it 6.4.
  it("judges a burr by the field's own scale, past where the atlas stops growing", () => {
    const field = { unit: 45, pixelRatio: 3 };
    const judged = (scale: ArtScale): readonly boolean[] => [
      isBarbed(scale, 1),
      isGlinted(scale, 1),
    ];

    expect({
      field: judged(field),
      atlas: judged(bakedScale(field)),
    }).toEqual({ field: [true, true], atlas: [false, false] });
  });

  it.each([
    ["light", ART_PALETTE, ART_PALETTE.shot, WHITE],
    [
      "dark",
      DARK_PALETTE,
      DARK_PALETTE.field,
      mixTone(burrInk(DARK_PALETTE), WHITE, 0.6),
    ],
  ] as const)(
    "cases each thorn and the seed in the field's color on a %s field, under the thorns in the burr's ink, the seed and the glint as the kit mixes them",
    (_, palette, sunkToward, glint) => {
      const frames = burrFrames(palette, ART_SCALE);
      const colors = frameNamed(frames, BURR_FRAMES.adrift).commands.map(
        ({ color }) => color,
      );
      const ink = burrInk(palette);
      const firstInk = colors.indexOf(ink);

      expect({
        casing: new Set(colors.slice(0, firstInk)),
        thorns: colors.slice(firstInk, -1),
        seed: colors.at(-1),
        glint: frameNamed(frames, BURR_FRAMES.glint).commands.map(
          ({ color, alpha }) => [color, alpha],
        ),
      }).toEqual({
        casing: new Set([palette.outline]),
        thorns: Array(6).fill(ink),
        seed: mixTone(ink, sunkToward, 0.6),
        glint: [[glint, 0.85]],
      });
    },
  );

  /**
   * Returns where How to play's picture of a burr has the burr's middle,
   * by the burr adrift's frame, which draws it about its own middle, as
   * the picture's first command does but moved.
   */
  function pictureMiddle(picture: ArtFrame, adrift: ArtFrame): Point {
    const [moved] = picture.commands.flatMap(edgeOf);
    const [first] = adrift.commands.flatMap(edgeOf);
    return {
      x: adrift.width / 2 + (moved?.x ?? NaN) - (first?.x ?? NaN),
      y: adrift.height / 2 + (moved?.y ?? NaN) - (first?.y ?? NaN),
    };
  }

  // How to play shows the picture a device pixel to a CSS pixel, so a burr
  // there reaches 0.6 of the atlas's unit in CSS pixels, whatever the
  // device's pixel ratio.
  it.each([
    { unit: 16, pixelRatio: 3 },
    { unit: 32, pixelRatio: 3 },
    { unit: 12, pixelRatio: 1 },
  ])(
    "draws How to play's picture of a burr barbed, its glint toward the light, at a unit of $unit, $pixelRatio to a CSS pixel",
    (scale) => {
      const frames = burrFrames(ART_PALETTE, scale);
      const picture = frameNamed(frames, BURR_FRAMES.picture);
      const middle = pictureMiddle(
        picture,
        frameNamed(frames, BURR_FRAMES.adrift),
      );
      const glint = picture.commands.at(-1);
      const toward = burrGlintAt(ART_PALETTE, 1, { x: 0, y: 0 });

      expect({
        thorns: thornCorners(picture),
        glint: glint?.kind === "circle" && {
          x: billionths(glint.x - middle.x),
          y: billionths(glint.y - middle.y),
        },
      }).toEqual({
        thorns: Array(6).fill(6),
        glint: {
          x: billionths(toward.x * scale.unit),
          y: billionths(toward.y * scale.unit),
        },
      });
    },
  );

  it("draws How to play's picture of a burr bare, without its glint, where it shows too small for them", () => {
    const frames = burrFrames(ART_PALETTE, { unit: 10, pixelRatio: 1 });
    const picture = frameNamed(frames, BURR_FRAMES.picture);

    expect({
      thorns: thornCorners(picture),
      commands: picture.commands.length,
    }).toEqual({
      thorns: Array(6).fill(5),
      commands: frameNamed(frames, BURR_FRAMES.bare).commands.length,
    });
  });
});

describe("burrInk", () => {
  // The kit's `burrInk()` gives these for the specs' roles.
  it.each([
    ["light", ART_PALETTE, 0x703e2f],
    ["dark", DARK_PALETTE, 0x916952],
  ] as const)(
    "mixes a burr's brown on a %s field from the warning and the danger, dulled by the muted text, as the kit does",
    (_, palette, ink) => {
      expect(burrInk(palette)).toBe(ink);
    },
  );
});

describe("burrGlintAt", () => {
  it("puts a burr's glint toward the light, as far out as the kit's, by the burr's size", () => {
    const { way } = ART_PALETTE.rockLight;
    const at = burrGlintAt(ART_PALETTE, CLINGING_SHARE, { x: 0, y: 0 });

    expect({
      way: billionths(Math.atan2(at.y, at.x)),
      out: billionths(Math.hypot(at.x, at.y)),
    }).toEqual({
      way: billionths(Math.atan2(way.y, way.x)),
      out: billionths(Math.hypot(0.09, 0.1) * BURR_RADIUS * CLINGING_SHARE),
    });
  });
});
