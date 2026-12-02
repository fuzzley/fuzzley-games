import { cssHex } from "@fz/phaser/color";
import { designCall } from "../../testing/design_files";
import {
  designMarks,
  designSvg,
  marksOf,
  portMarks,
} from "../../testing/design_svg";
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
  seeded,
  shape,
  star,
  starPath,
  stitch,
  stroke,
} from "./kit";

/** The design's kit, whose drawings the port's are held to. */
const KIT = "art/kit.mjs";

/** The colors the cases draw in. */
const FELT = 0xc08d68;
const DARK = 0x37a099;

/** Returns what the design's kit returns of a function by its name, called with some arguments. */
function designKit(
  name: string,
  ...args: readonly unknown[]
): Promise<unknown> {
  return designCall(KIT, name, ...args);
}

/**
 * Returns the design's seeded source of numbers from a seed.
 *
 * @throws {TypeError} Where the design's `seeded()` returns no function.
 */
async function designSource(seed: number): Promise<() => unknown> {
  const source = await designKit("seeded", seed);
  if (!isSource(source)) {
    throw new TypeError("The design's seeded() returned no source.");
  }
  return source;
}

/** Returns whether a value is a source of numbers, as the design's seeded() returns one. */
function isSource(value: unknown): value is () => unknown {
  return typeof value === "function";
}

/** The clip the design's group cases clip to, a disc of radius 9.5. */
const DESIGN_CLIP = `<clipPath id="c"><circle r="9.5"/></clipPath>`;

/**
 * Returns the marks the design's kit's group draws of a disc of radius 12,
 * moved by a transform and with its `more`, after {@link DESIGN_CLIP}.
 */
async function designGroupMarks(
  transform: string,
  more: string,
): Promise<readonly string[]> {
  const inner = `<circle cx="0" cy="0" r="12" fill="${cssHex(FELT)}"/>`;
  const svg = await designSvg(KIT, "group", transform, inner, more);
  return marksOf(`<svg>${DESIGN_CLIP}${svg}</svg>`);
}

/**
 * Each drawing of the kit, the port's beside the design's function and the
 * arguments it is called with, its colors in hex and its `more` written as
 * the design writes it.
 */
const DRAWINGS: readonly (readonly [
  name: string,
  port: () => Art,
  design: string,
  args: readonly unknown[],
])[] = [
  [
    "a shape",
    () => shape("M0 0 L10 0 L5 8 Z", FELT),
    "shape",
    ["M0 0 L10 0 L5 8 Z", cssHex(FELT)],
  ],
  [
    "a shape outlined, filled even-odd, at an opacity",
    () =>
      shape("M0 0 H20 V20 H0 Z M5 5 H15 V15 H5 Z", FELT, {
        stroke: { color: FELT, width: 3 },
        rule: "evenodd",
        opacity: 0.72,
      }),
    "shape",
    [
      "M0 0 H20 V20 H0 Z M5 5 H15 V15 H5 Z",
      cssHex(FELT),
      `opacity="0.72" fill-rule="evenodd" stroke="${cssHex(FELT)}" stroke-width="3" stroke-linejoin="round"`,
    ],
  ],
  [
    "a stroke, its width rounded",
    () => stroke("M-44,-20 L-26,-22", FELT, 4.04),
    "stroke",
    ["M-44,-20 L-26,-22", cssHex(FELT), 4.04],
  ],
  [
    "a stroke at an opacity, turned",
    () =>
      stroke("M0 0 Q5 -8 10 0", FELT, 2, {
        opacity: 0.75,
        transform: "rotate(30 5 0)",
      }),
    "stroke",
    [
      "M0 0 Q5 -8 10 0",
      cssHex(FELT),
      2,
      `opacity="0.75" transform="rotate(30 5 0)"`,
    ],
  ],
  [
    "a stitch",
    () => stitch("M-98,-74 A98,16 0 0 0 98,-74", DARK),
    "stitch",
    ["M-98,-74 A98,16 0 0 0 98,-74", cssHex(DARK)],
  ],
  [
    "a stitch of its own width and dash",
    () => stitch("M72,-122.5 H148", DARK, 2, "4 5"),
    "stitch",
    ["M72,-122.5 H148", cssHex(DARK), 2, "4 5"],
  ],
  [
    "a disc, rounded",
    () => disc(-18.24, -13.01, 4.44, FELT),
    "disc",
    [-18.24, -13.01, 4.44, cssHex(FELT)],
  ],
  [
    "a disc at an opacity",
    () => disc(23, -6, 21, FELT, { opacity: 0.2 }),
    "disc",
    [23, -6, 21, cssHex(FELT), `opacity="0.2"`],
  ],
  [
    "an oval",
    () => oval(-22.04, -6, 13, 17.06, FELT),
    "oval",
    [-22.04, -6, 13, 17.06, cssHex(FELT)],
  ],
  [
    "an oval turned about its middle",
    () => oval(-13, -162, 12, 7, FELT, -32),
    "oval",
    [-13, -162, 12, 7, cssHex(FELT), -32],
  ],
  [
    "an oval turned, at an opacity",
    () => oval(13, -163, 12, 7, FELT, 32, { opacity: 0.5 }),
    "oval",
    [13, -163, 12, 7, cssHex(FELT), 32, `opacity="0.5"`],
  ],
  [
    "a box",
    () => box(-7, -10.04, 14, 6, 3, FELT),
    "box",
    [-7, -10.04, 14, 6, 3, cssHex(FELT)],
  ],
  [
    "a box turned about its middle, at an opacity",
    () => box(-3, -30, 6, 30, 3, FELT, 26, { opacity: 0.4 }),
    "box",
    [-3, -30, 6, 30, 3, cssHex(FELT), 26, `opacity="0.4"`],
  ],
  [
    "a star",
    () => star(4, -6, 22, FELT, 12),
    "star",
    [4, -6, 22, cssHex(FELT), 12],
  ],
  ["a pom-pom", () => pom(0, 0, 24, FELT), "pom", [0, 0, 24, cssHex(FELT)]],
  [
    "a pom-pom of its own bumps",
    () => pom(3, 4, 10, FELT, 7),
    "pom",
    [3, 4, 10, cssHex(FELT), 7],
  ],
  [
    "a button",
    () => button(0, 0, 14, FELT, DARK),
    "button",
    [0, 0, 14, cssHex(FELT), cssHex(DARK)],
  ],
  [
    "a flower",
    () => flower(0, 0, 24, FELT, DARK),
    "flower",
    [0, 0, 24, cssHex(FELT), cssHex(DARK)],
  ],
  [
    "a flower of its own petals, turned",
    () => flower(5, -2, 18, FELT, DARK, 5, 20),
    "flower",
    [5, -2, 18, cssHex(FELT), cssHex(DARK), 5, 20],
  ],
  [
    "a bow",
    () => bow(0, -2, 40, FELT, DARK),
    "bow",
    [0, -2, 40, cssHex(FELT), cssHex(DARK)],
  ],
  [
    "a bow with tails",
    () => bow(36, -90, 30, FELT, DARK, true),
    "bow",
    [36, -90, 30, cssHex(FELT), cssHex(DARK), true],
  ],
];

describe("the kit's drawings", () => {
  it.each(DRAWINGS)(
    "draws %s as the design's kit does",
    async (_, port, design, args) => {
      const expected = await designMarks(KIT, design, ...args);

      expect(portMarks(port())).toEqual(expected);
    },
  );
});

describe("group", () => {
  it("moves and turns what it holds by a transform, at an opacity, inside a clip", async () => {
    const designed = await designGroupMarks(
      "translate(40 -104) rotate(16)",
      `opacity="0.6" clip-path="url(#c)"`,
    );

    const drawn = group("translate(40 -104) rotate(16)", disc(0, 0, 12, FELT), {
      opacity: 0.6,
      clip: { d: ovalPath(0, 0, 9.5, 9.5) },
    });

    expect(portMarks(drawn)).toEqual(designed);
  });

  it.each([
    ["fades", { opacity: 0.5 }, `opacity="0.5"`],
    ["clips", { clip: { d: ovalPath(0, 0, 9.5, 9.5) } }, `clip-path="url(#c)"`],
  ] as const)(
    "%s what it holds with no transform",
    async (_, more, designMore) => {
      const designed = await designGroupMarks("", designMore);

      const drawn = group("", disc(0, 0, 12, FELT), more);

      expect(portMarks(drawn)).toEqual(designed);
    },
  );

  it("gives what it holds as it is where it moves, fades and clips nothing", () => {
    const inner = disc(0, 0, 12, FELT);

    expect(group("", inner)).toBe(inner);
  });
});

describe("the kit's numbers", () => {
  it("rounds as the design writes a number into a path", async () => {
    const numbers = [12.34, -0.05, 99.96, 7.25];

    const rounded = numbers.map(r1);

    expect(rounded).toEqual(
      await Promise.all(numbers.map((n) => designKit("r1", n))),
    );
  });

  it("writes points as the design writes them", async () => {
    expect(pts(-2.44, 98.15, 0)).toBe(await designKit("pts", -2.44, 98.15, 0));
  });

  it("finds a point at an angle clockwise from straight up", async () => {
    expect(polar(100, 30)).toEqual(await designKit("polar", 100, 30));
  });

  it("gives the numbers the design's seeded source gives, in turn", async () => {
    const draws = await designSource(7 + 5 * 131);
    const mine = seeded(7 + 5 * 131);

    const numbers = [mine(), mine(), mine()];

    expect(numbers).toEqual([draws(), draws(), draws()]);
  });

  it("starts a seeded source of 0 as the design does, from 1", () => {
    const fromNothing = seeded(0);
    const fromOne = seeded(1);

    expect(fromNothing()).toBe(fromOne());
  });

  it("mixes two colors as the design does", async () => {
    const mixed = mix(0xea2066, 0x0e1a2b, 0.26);

    expect(cssHex(mixed)).toBe(
      await designKit("mix", "#ea2066", "#0e1a2b", 0.26),
    );
  });

  it("rounds a channel that comes to a half as the design does", async () => {
    const mixed = mix(0x010101, 0x242424, 0.3);

    expect(cssHex(mixed)).toBe(
      await designKit("mix", "#010101", "#242424", 0.3),
    );
  });

  it("writes a star's path as the design does", async () => {
    expect(starPath(0, 0, 20, 10, 6, 0.5)).toBe(
      await designKit("starPath", 0, 0, 20, 10, 6, 0.5),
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
