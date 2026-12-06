import { createXorshift } from "@fz/core/random";
import { cssHex } from "@fz/phaser/color";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { portMarks } from "../../testing/svg_marks";
import {
  type Art,
  bow,
  box,
  boxPath,
  button,
  disc,
  flower,
  group,
  mix,
  oval,
  ovalPath,
  polar,
  pom,
  pts,
  r1,
  roundBoxPath,
  shape,
  star,
  starPath,
  stitch,
  stroke,
} from "./kit";

/** The colors the cases draw in. */
const FELT = 0xc08d68;
const DARK = 0x37a099;

/** Pinned kit drawing marks by test case name. */
const PINNED_DRAWINGS: Readonly<Record<string, readonly string[]>> =
  ART_MARKS.kit.drawings;

/** Pinned xorshift sequence digests by seed. */
const PINNED_XORSHIFT: Readonly<Record<string, string>> =
  ART_MARKS.kit.xorshift;

/** Each drawing of the kit paired with its test case name. */
const DRAWINGS: readonly (readonly [name: string, port: () => Art])[] = [
  ["a shape", () => shape("M0 0 L10 0 L5 8 Z", FELT)],
  [
    "a shape outlined, filled even-odd, at an opacity",
    () =>
      shape("M0 0 H20 V20 H0 Z M5 5 H15 V15 H5 Z", FELT, {
        stroke: { color: FELT, width: 3 },
        rule: "evenodd",
        opacity: 0.72,
      }),
  ],
  [
    "a stroke, its width rounded",
    () => stroke("M-44,-20 L-26,-22", FELT, 4.04),
  ],
  [
    "a stroke at an opacity, turned",
    () =>
      stroke("M0 0 Q5 -8 10 0", FELT, 2, {
        opacity: 0.75,
        transform: "rotate(30 5 0)",
      }),
  ],
  ["a stitch", () => stitch("M-98,-74 A98,16 0 0 0 98,-74", DARK)],
  [
    "a stitch of its own width and dash",
    () => stitch("M72,-122.5 H148", DARK, 2, "4 5"),
  ],
  ["a disc, rounded", () => disc(-18.24, -13.01, 4.44, FELT)],
  ["a disc at an opacity", () => disc(23, -6, 21, FELT, { opacity: 0.2 })],
  ["an oval", () => oval(-22.04, -6, 13, 17.06, FELT)],
  ["an oval turned about its middle", () => oval(-13, -162, 12, 7, FELT, -32)],
  [
    "an oval turned, at an opacity",
    () => oval(13, -163, 12, 7, FELT, 32, { opacity: 0.5 }),
  ],
  ["a box", () => box(-7, -10.04, 14, 6, 3, FELT)],
  [
    "a box turned about its middle, at an opacity",
    () => box(-3, -30, 6, 30, 3, FELT, 26, { opacity: 0.4 }),
  ],
  ["a star", () => star(4, -6, 22, FELT, 12)],
  ["a pom-pom", () => pom(0, 0, 24, FELT)],
  ["a pom-pom of its own bumps", () => pom(3, 4, 10, FELT, 7)],
  ["a button", () => button(0, 0, 14, FELT, DARK)],
  ["a flower", () => flower(0, 0, 24, FELT, DARK)],
  [
    "a flower of its own petals, turned",
    () => flower(5, -2, 18, FELT, DARK, 5, 20),
  ],
  ["a bow", () => bow(0, -2, 40, FELT, DARK)],
  ["a bow with tails", () => bow(36, -90, 30, FELT, DARK, true)],
];

describe("the kit's drawings", () => {
  it.each(DRAWINGS)("draws %s matching its pinned marks", (name, port) => {
    expect(portMarks(port())).toEqual(PINNED_DRAWINGS[name]);
  });
});

describe("group", () => {
  it("moves and turns what it holds by a transform, at an opacity, inside a clip", () => {
    const drawn = group("translate(40 -104) rotate(16)", disc(0, 0, 12, FELT), {
      opacity: 0.6,
      clip: { d: ovalPath(0, 0, 9.5, 9.5) },
    });

    expect(portMarks(drawn)).toEqual(ART_MARKS.kit.groups.full);
  });

  it.each([
    ["fades", { opacity: 0.5 }, ART_MARKS.kit.groups.fade],
    [
      "clips",
      { clip: { d: ovalPath(0, 0, 9.5, 9.5) } },
      ART_MARKS.kit.groups.clip,
    ],
  ] as const)("%s what it holds with no transform", (_, more, expected) => {
    const drawn = group("", disc(0, 0, 12, FELT), more);

    expect(portMarks(drawn)).toEqual(expected);
  });

  it("gives what it holds as it is where it moves, fades and clips nothing", () => {
    const inner = disc(0, 0, 12, FELT);

    expect(group("", inner)).toBe(inner);
  });
});

describe("the kit's numbers", () => {
  it("rounds numbers to one decimal place for paths", () => {
    expect([12.34, -0.05, 99.96, 7.25].map(r1)).toEqual([12.3, -0, 100, 7.3]);
  });

  it("writes rounded points separated by spaces", () => {
    expect(pts(-2.44, 98.15, 0)).toBe("-2.4 98.2 0");
  });

  it("finds a point at an angle clockwise from straight up", () => {
    const [x, y] = polar(100, 30);

    expect(x).toBeCloseTo(50, 12);
    expect(y).toBeCloseTo(-86.60254037844388, 12);
  });

  it("mixes two colors by linear channel interpolation", () => {
    const mixed = mix(0xea2066, 0x0e1a2b, 0.26);

    expect(cssHex(mixed)).toBe("#b11e57");
  });

  it("rounds a channel that comes to a half upward", () => {
    const mixed = mix(0x010101, 0x242424, 0.3);

    expect(cssHex(mixed)).toBe("#0c0c0c");
  });

  it("writes a star's path", () => {
    expect(starPath(0, 0, 20, 10, 6, 0.5)).toBe(
      "M3.5 -19.7 L6.4 -7.7 L18.8 -6.8 L9.8 1.7 L15.3 12.9 L3.4 9.4 L-3.5 19.7 L-6.4 7.7 L-18.8 6.8 L-9.8 -1.7 L-15.3 -12.9 L-3.4 -9.4 Z",
    );
  });
});

describe("boxPath", () => {
  it("writes a rectangle's outline from its corner across and down, each number rounded", () => {
    expect(boxPath(-140.04, 20, 280, 140.02)).toBe(
      "M-140 20 H140 V160 H-140 Z",
    );
  });
});

describe("roundBoxPath", () => {
  it("writes a rectangle's outline with round corners from the top of its left corner clockwise, each number rounded, as SVG strokes one", () => {
    expect(roundBoxPath(-96.04, 130, 192, 44.02, 10)).toBe(
      "M-86 130 H86 A10 10 0 0 1 96 140 V164 A10 10 0 0 1 86 174 H-86 A10 10 0 0 1 -96 164 V140 A10 10 0 0 1 -86 130 Z",
    );
  });

  it("rounds no corner further than half its shorter side, as SVG rounds a rectangle's", () => {
    expect(roundBoxPath(0, 0, 40, 10, 8)).toBe(
      "M5 0 H35 A5 5 0 0 1 40 5 V5 A5 5 0 0 1 35 10 H5 A5 5 0 0 1 0 5 V5 A5 5 0 0 1 5 0 Z",
    );
  });
});

describe("ovalPath", () => {
  it("writes an oval as two arcs from its left to its right and back, each number rounded", () => {
    expect(ovalPath(0, 62.01, 56, 46)).toBe(
      "M-56 62 A56 46 0 1 0 56 62 A56 46 0 1 0 -56 62 Z",
    );
  });
});

/** Representative seeds used by art scatter and visit solvers. */
const SEEDS: readonly number[] = [
  1,
  7 + 5 * 131,
  1017,
  "first-customer".length * 7919 + 4000,
  7919 * 6 + 4000,
  2 ** 31 - 1,
];

describe("createXorshift", () => {
  it.each(SEEDS)(
    "draws the pinned 1,000-number sequence from seed %i",
    (seed) => {
      const rng = createXorshift(seed);

      const numbers = Array.from({ length: 1000 }, () => rng());

      expect(canonicalDigest(numbers)).toBe(PINNED_XORSHIFT[String(seed)]);
    },
  );
});
