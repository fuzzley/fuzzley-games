import type { ColorMode } from "@fz/style/themes";
import { designView } from "../../testing/design_files";
import { paletteForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { pictureOf } from "./drawing";
import { FACES } from "./faces";
import {
  CARD_MOVES,
  CARD_REACH,
  LIANA_PICTURES,
  type LianaPose,
  liana,
  lianaMark,
  lianaOnCard,
  lianaWelcoming,
  wobblePose,
} from "./liana";

/** The design's Liana, whom the port's is held to. */
const LIANA = "art/liana.mjs";

/** Both modes, each of which she is drawn in. */
const MODES: readonly ColorMode[] = ["dark", "light"];

/** The poses the design's sheet of her draws her in beyond her faces, and her eyes moved to look somewhere. */
const POSES: readonly LianaPose[] = [
  { face: "wink", tilt: 4 },
  { sway: 11, tilt: -5 },
  { face: "happy", lift: 34, squash: 1.06, sway: -6 },
  { face: "wide", gaze: { dx: 7, dy: -4 } },
  { face: "blink", gaze: { dy: 5 } },
];

/** The places and sizes the design's sheet draws her mark at, each with a face. */
const MARKS = [
  [-154, 112, 28, "rest"],
  [-72, 84, 52, "happy"],
  [86, -10, 104, "rest"],
  [0, 0, 128, "wink"],
] as const;

describe("liana", () => {
  it.each(MODES.flatMap((mode) => FACES.map((face) => [mode, face] as const)))(
    "draws her in the %s mode making the %s face as the design does",
    async (mode, face) => {
      const drawn = liana(mode, { face });

      expect(portMarks(drawn)).toEqual(
        await designMarks(LIANA, "lianaSvg", await paletteForDesign(mode), {
          face,
        }),
      );
    },
  );

  it.each(MODES.flatMap((mode) => POSES.map((pose) => [mode, pose] as const)))(
    "draws her in the %s mode posed %j as the design does",
    async (mode, pose) => {
      const drawn = liana(mode, pose);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          LIANA,
          "lianaSvg",
          await paletteForDesign(mode),
          pose,
        ),
      );
    },
  );

  it("draws her at rest given no pose", async () => {
    const drawn = liana("dark");

    expect(portMarks(drawn)).toEqual(
      await designMarks(LIANA, "lianaSvg", await paletteForDesign("dark")),
    );
  });
});

describe("lianaMark", () => {
  it.each(
    MODES.flatMap((mode) => MARKS.map((mark) => [mode, ...mark] as const)),
  )(
    "draws her mark in the %s mode at (%d, %d), %d to each side, making the %s face, as the design does",
    async (mode, cx, cy, half, face) => {
      const drawn = lianaMark(mode, cx, cy, half, face);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          LIANA,
          "lianaMark",
          await paletteForDesign(mode),
          cx,
          cy,
          half,
          face,
        ),
      );
    },
  );

  it.each(FACES)(
    "draws her mark making the %s face as the design does",
    async (face) => {
      const drawn = lianaMark("dark", 0, 0, 128, face);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          LIANA,
          "lianaMark",
          await paletteForDesign("dark"),
          0,
          0,
          128,
          face,
        ),
      );
    },
  );

  it.each(MODES.flatMap((mode) => POSES.map((pose) => [mode, pose] as const)))(
    "draws her mark in the %s mode posed %j as the design does",
    async (mode, pose) => {
      const face = pose.face ?? "rest";

      const drawn = lianaMark(mode, 0, 0, 128, face, pose);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          LIANA,
          "lianaMark",
          await paletteForDesign(mode),
          0,
          0,
          128,
          face,
          pose,
        ),
      );
    },
  );

  it("draws her mark at rest given no face", async () => {
    const drawn = lianaMark("light", 10, 20, 64);

    expect(portMarks(drawn)).toEqual(
      await designMarks(
        LIANA,
        "lianaMark",
        await paletteForDesign("light"),
        10,
        20,
        64,
      ),
    );
  });
});

describe("LIANA_PICTURES", () => {
  it.each(MODES)(
    "shows her whole at rest in the %s mode in the box the design's file of her shows",
    (mode) => {
      const picture = LIANA_PICTURES[mode].whole;

      expect(picture).toEqual(
        pictureOf(designView("art/svg/liana.svg"), liana(mode)),
      );
    },
  );

  it.each(MODES)(
    "shows her mark at rest in the %s mode filling the box the design's file of it shows",
    (mode) => {
      const view = designView("art/svg/liana-mark.svg");
      const [x, y, half] = view;

      const picture = LIANA_PICTURES[mode].mark;

      expect(picture).toEqual(pictureOf(view, lianaMark(mode, x, y, half)));
    },
  );

  it.each(MODES)(
    "shows her mark glad in the %s mode in the box of her mark at rest, as the house card greets with",
    (mode) => {
      const view = designView("art/svg/liana-mark.svg");
      const [x, y, half] = view;

      const picture = LIANA_PICTURES[mode].glad;

      expect(picture).toEqual(
        pictureOf(view, lianaMark(mode, x, y, half, "happy")),
      );
    },
  );
});

describe("lianaWelcoming", () => {
  it.each([
    ["rest", {}],
    ["blink", { face: "blink" }],
    ["glad", { face: "happy" }],
    ["left", { gaze: { dx: -7, dy: 4 } }],
    ["right", { gaze: { dx: 7, dy: 4 } }],
  ] as const)(
    "shows her whole at her welcome with the %s face, as the design draws her posed %j, in the box of her whole",
    (face, pose: LianaPose) => {
      const picture = lianaWelcoming("dark", face);

      expect(picture).toEqual(
        pictureOf(designView("art/svg/liana.svg"), liana("dark", pose)),
      );
    },
  );

  it.each(
    MODES.flatMap((mode) => [
      [mode, { gaze: { dx: -7, dy: 4 } }] as const,
      [mode, { gaze: { dx: 7, dy: 4 } }] as const,
    ]),
  )(
    "draws her in the %s mode looking at a choice, posed %j, as the design does",
    async (mode, pose) => {
      const drawn = liana(mode, pose);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          LIANA,
          "lianaSvg",
          await paletteForDesign(mode),
          pose,
        ),
      );
    },
  );
});

describe("wobblePose", () => {
  /** Her pose at each frame of her wobble on the house card, as it is drawn. */
  const FRAMES = Array.from({ length: 28 }, (_, i) => wobblePose(i / 27));

  it("begins with her upright, squashed and her braids swung back, as if jolted", () => {
    const { tilt, sway, squash } = wobblePose(0);

    expect([tilt, sway, squash]).toEqual([
      0,
      expect.closeTo(CARD_MOVES.wobble.sway * Math.sin(-0.9), 9),
      expect.closeTo(1 - CARD_MOVES.wobble.squash, 9),
    ]);
  });

  it("leans her one way and the other, never past the wobble's lean", () => {
    const tilts = FRAMES.map(({ tilt }) => tilt ?? 0);

    expect({
      most: Math.max(...tilts) <= CARD_MOVES.wobble.tilt,
      least: Math.min(...tilts) >= -CARD_MOVES.wobble.tilt,
      bothWays: Math.max(...tilts) > 3 && Math.min(...tilts) < -1,
    }).toEqual({ most: true, least: true, bothWays: true });
  });

  it("settles her within half a degree and a thousandth of her height as it ends", () => {
    const { tilt = 0, sway = 0, squash = 1 } = wobblePose(1);

    expect({
      tilt: Math.abs(tilt) < 0.5,
      sway: Math.abs(sway) < 0.5,
      squash: Math.abs(squash - 1) < 0.001,
    }).toEqual({ tilt: true, sway: true, squash: true });
  });
});

describe("lianaOnCard", () => {
  /** The box her pictures on the card show: her mark's, as wide again as `CARD_REACH` asks. */
  const VIEW = [0, 0, 128 * CARD_REACH] as const;

  it.each(MODES)(
    "draws her at rest with her eyes open, and blinking, in the %s mode, her mark in a box wider than its own",
    (mode) => {
      const { rest, blink } = lianaOnCard(mode);

      expect({ rest, blink, side: rest.width }).toEqual({
        rest: pictureOf(VIEW, lianaMark(mode, 0, 0, 128, "rest")),
        blink: pictureOf(VIEW, lianaMark(mode, 0, 0, 128, "blink")),
        side: 300,
      });
    },
  );

  it("draws a frame of her wobble for each 30th of a second of it, and one more as it ends, each posed as far through it", () => {
    const { wobble } = lianaOnCard("light");

    expect(wobble).toEqual(
      Array.from({ length: 28 }, (_, i) =>
        pictureOf(
          VIEW,
          lianaMark("light", 0, 0, 128, "rest", wobblePose(i / 27)),
        ),
      ),
    );
  });
});
