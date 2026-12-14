import path from "node:path";
import { keysOf, recordOf } from "@fz/core/records";
import { type Rgb, deltaE, rgbOf, stylesheetPalettes } from "@fz/style/testing";
import { type ColorMode, THEMES } from "@fz/style/themes";
import { KIND_IDS, type KindId } from "../../rules/clumps/shapes";
import { ART_ROLES, artPalette } from "./art_palette";

// How far apart the kinds' inks stay for each sort of eyes, measured as
// `docs/fuzz-dump/art/sight.md` measures the design's: each ink put
// through the matrices of Machado, Oliveira and Fernandes (2009) for eyes
// that lack one kind of cone altogether, and through luminance alone for
// eyes that see no color, rounded to a whole color, and the closest two
// kinds' plain CIE76 distance in L*a*b*, to a whole number. Where a pair
// comes close, the kinds' outlines tell them apart, as the round blue and
// the fringed violet, the house's closest for eyes with no green cones,
// are told by their shapes.

/** The game's palettes, as its global stylesheet sets them. */
const PALETTES = stylesheetPalettes(
  // Built from `import.meta.dirname`, since jsdom's `URL` isn't Node's.
  path.join(import.meta.dirname, "../../app/styles/global.scss"),
);

/** A row of a matrix, its weights of linear red, green and blue. */
type Row = readonly [number, number, number];

/** A 3 × 3 matrix that takes linear red, green and blue to the same as some eyes see them. */
type Matrix = readonly [Row, Row, Row];

/** How each sort of eyes sees linear red, green and blue, by its name in `sight.md`. */
const SIGHTS = {
  "Full color": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  "No red cones": [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  "No green cones": [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  "No blue cones": [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  "No color": [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
} as const satisfies Readonly<Record<string, Matrix>>;

/** A sort of eyes, as `sight.md` names it. */
type Sight = keyof typeof SIGHTS;

/** Describes the two kinds whose inks come closest for one sort of eyes, and how far apart they are. */
interface Closest {
  readonly pair: readonly [KindId, KindId];
  readonly distance: number;
}

/** Every sort of eyes, as `SIGHTS` lists them. */
const SIGHT_NAMES: readonly Sight[] = keysOf(SIGHTS);

/**
 * The closest pair of kinds for each sort of eyes in each mode, pinned:
 * every palette of a mode takes its mode's inks.
 */
const PINNED: Readonly<Record<ColorMode, Readonly<Record<Sight, Closest>>>> = {
  light: {
    "Full color": { pair: ["blue", "violet"], distance: 36 },
    "No red cones": { pair: ["blue", "violet"], distance: 10 },
    "No green cones": { pair: ["blue", "violet"], distance: 2 },
    "No blue cones": { pair: ["blue", "green"], distance: 18 },
    "No color": { pair: ["violet", "pink"], distance: 0 },
  },
  dark: {
    "Full color": { pair: ["blue", "violet"], distance: 33 },
    "No red cones": { pair: ["blue", "violet"], distance: 9 },
    "No green cones": { pair: ["blue", "violet"], distance: 1 },
    "No blue cones": { pair: ["red", "pink"], distance: 14 },
    "No color": { pair: ["blue", "pink"], distance: 1 },
  },
};

/** Returns a channel of sRGB, from 0 to 255, as light, from 0 to 1. */
function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Returns light, from 0 to 1, as a channel of sRGB rounded to a whole number from 0 to 255. */
function encoded(light: number): number {
  const value = Math.min(1, Math.max(0, light));
  const s =
    value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

/** Returns a color as eyes that see through a matrix see it, rounded to a whole color. */
function seen(color: number, matrix: Matrix): Rgb {
  const [red, green, blue] = rgbOf(color);
  const through = (row: Row): number =>
    encoded(
      row[0] * linear(red) + row[1] * linear(green) + row[2] * linear(blue),
    );
  return [through(matrix[0]), through(matrix[1]), through(matrix[2])];
}

/** Returns the two kinds whose inks come closest through a matrix, and how far apart they are, to a whole number. */
function closestOf(
  inks: Readonly<Record<KindId, number>>,
  matrix: Matrix,
): Closest {
  const pairs = KIND_IDS.flatMap((one, i) =>
    KIND_IDS.slice(i + 1).map((other) => ({
      pair: [one, other] as const,
      distance: deltaE(seen(inks[one], matrix), seen(inks[other], matrix)),
    })),
  );
  const [first, ...rest] = pairs;
  if (first === undefined) throw new Error("No two kinds to measure.");
  const closest = rest.reduce(
    (best, pair) => (pair.distance < best.distance ? pair : best),
    first,
  );
  return { pair: closest.pair, distance: Math.round(closest.distance) };
}

/** Describes one of the design's palettes as `sight.md` measures it: its kinds' inks, as `docs/fuzz-dump/art/fuzz.mjs` sets them, and the closest pair for each sort of eyes, as `sight.md` gives it. */
interface DesignSight {
  readonly name: string;
  readonly inks: Readonly<Record<KindId, number>>;
  readonly closest: Readonly<Record<Sight, Closest>>;
}

/** The design's two palettes, as `sight.md` measures them. */
const DESIGN_SIGHTS: readonly DesignSight[] = [
  {
    name: "Midnight blue",
    inks: {
      blue: 0x4cc4ff,
      red: 0xf4635e,
      amber: 0xf6af1c,
      green: 0x43c774,
      violet: 0xa97bf1,
      pink: 0xef6bb3,
    },
    closest: {
      "Full color": { pair: ["violet", "pink"], distance: 43 },
      "No red cones": { pair: ["blue", "pink"], distance: 22 },
      "No green cones": { pair: ["red", "green"], distance: 12 },
      "No blue cones": { pair: ["blue", "green"], distance: 13 },
      "No color": { pair: ["red", "violet"], distance: 0 },
    },
  },
  {
    name: "Classic felt",
    inks: {
      blue: 0x246fd1,
      red: 0xd5312d,
      amber: 0xc88a00,
      green: 0x288040,
      violet: 0x8b55d2,
      pink: 0xcc3187,
    },
    closest: {
      "Full color": { pair: ["blue", "violet"], distance: 34 },
      "No red cones": { pair: ["blue", "violet"], distance: 7 },
      "No green cones": { pair: ["blue", "violet"], distance: 6 },
      "No blue cones": { pair: ["blue", "green"], distance: 17 },
      "No color": { pair: ["blue", "green"], distance: 0 },
    },
  },
];

/** Returns the closest pair of kinds for each sort of eyes. */
function measuredOf(
  inks: Readonly<Record<KindId, number>>,
): Readonly<Record<Sight, Closest>> {
  return recordOf(SIGHT_NAMES, (sight) => closestOf(inks, SIGHTS[sight]));
}

describe("the kinds' distances", () => {
  it.each(DESIGN_SIGHTS)(
    "are measured as sight.md measures the design's own inks in $name",
    ({ inks, closest }) => {
      expect(measuredOf(inks)).toEqual(closest);
    },
  );
});

describe("the kinds' inks", () => {
  it.each(THEMES)(
    "stay as far apart in $name, for each sort of eyes, as pinned",
    ({ id, mode }) => {
      const { kinds } = artPalette(PALETTES.rolesIn(id, ART_ROLES), mode);

      expect(measuredOf(kinds)).toEqual(PINNED[mode]);
    },
  );
});
