import type { ColorMode } from "@fz/style/themes";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import ART_VIEWS from "../../testing/fixtures/art_views.json";
import { portMarks } from "../../testing/svg_marks";
import { type View, pictureOf } from "./drawing";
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

/** Both modes, each of which she is drawn in. */
const MODES: readonly ColorMode[] = ["dark", "light"];

/** Returns a pinned 3-tuple View from a JSON array. */
function viewTuple(values: readonly number[]): View {
  return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0];
}

/** Pinned whole-body and mark views for Liana. */
const LIANA_WHOLE_VIEW: View = viewTuple(ART_VIEWS.lianaViews.whole);
const LIANA_MARK_VIEW: View = viewTuple(ART_VIEWS.lianaViews.mark);

/** Additional posed cases beyond her faces, including gaze shifts. */
const POSES: readonly LianaPose[] = [
  { face: "wink", tilt: 4 },
  { sway: 11, tilt: -5 },
  { face: "happy", lift: 34, squash: 1.06, sway: -6 },
  { face: "wide", gaze: { dx: 7, dy: -4 } },
  { face: "blink", gaze: { dy: 5 } },
];

/** The places and sizes her mark is tested at, each with a face. */
const MARKS = [
  [-154, 112, 28, "rest"],
  [-72, 84, 52, "happy"],
  [86, -10, 104, "rest"],
  [0, 0, 128, "wink"],
] as const;

describe("liana", () => {
  it.each(MODES.flatMap((mode) => FACES.map((face) => [mode, face] as const)))(
    "draws her in the %s mode making the %s face matching her pinned marks",
    (mode, face) => {
      const drawn = liana(mode, { face });

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.faces[mode][face],
      );
    },
  );

  it.each(
    MODES.flatMap((mode) =>
      POSES.map((pose, index) => [mode, pose, index] as const),
    ),
  )(
    "draws her in the %s mode posed %j matching her pinned marks",
    (mode, pose, index) => {
      const drawn = liana(mode, pose);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.poses[mode][index],
      );
    },
  );

  it("draws her at rest given no pose matching her pinned marks", () => {
    const drawn = liana("dark");

    expect(canonicalDigest(portMarks(drawn))).toBe(ART_MARKS.liana.defaultDark);
  });
});

describe("lianaMark", () => {
  it.each(
    MODES.flatMap((mode) =>
      MARKS.map((mark, index) => [mode, ...mark, index] as const),
    ),
  )(
    "draws her mark in the %s mode at (%d, %d), %d to each side, making the %s face, matching her pinned marks",
    (mode, cx, cy, half, face, index) => {
      const drawn = lianaMark(mode, cx, cy, half, face);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.marks[mode][index],
      );
    },
  );

  it.each(FACES)(
    "draws her mark making the %s face matching her pinned marks",
    (face) => {
      const drawn = lianaMark("dark", 0, 0, 128, face);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.markFaces[face],
      );
    },
  );

  it.each(
    MODES.flatMap((mode) =>
      POSES.map((pose, index) => [mode, pose, index] as const),
    ),
  )(
    "draws her mark in the %s mode posed %j matching her pinned marks",
    (mode, pose, index) => {
      const face = pose.face ?? "rest";

      const drawn = lianaMark(mode, 0, 0, 128, face, pose);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.markPoses[mode][index],
      );
    },
  );

  it("draws her mark at rest given no face matching her pinned marks", () => {
    const drawn = lianaMark("light", 10, 20, 64);

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.liana.markDefaultLight,
    );
  });
});

describe("LIANA_PICTURES", () => {
  it.each(MODES)(
    "shows her whole at rest in the %s mode in her pinned whole view",
    (mode) => {
      const picture = LIANA_PICTURES[mode].whole;

      expect(picture).toEqual(pictureOf(LIANA_WHOLE_VIEW, liana(mode)));
    },
  );

  it.each(MODES)(
    "shows her mark at rest in the %s mode filling her pinned mark view",
    (mode) => {
      const [x, y, half] = LIANA_MARK_VIEW;

      const picture = LIANA_PICTURES[mode].mark;

      expect(picture).toEqual(
        pictureOf(LIANA_MARK_VIEW, lianaMark(mode, x, y, half)),
      );
    },
  );

  it.each(MODES)(
    "shows her mark glad in the %s mode in the box of her mark at rest, as the house card greets with",
    (mode) => {
      const [x, y, half] = LIANA_MARK_VIEW;

      const picture = LIANA_PICTURES[mode].glad;

      expect(picture).toEqual(
        pictureOf(LIANA_MARK_VIEW, lianaMark(mode, x, y, half, "happy")),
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
    "shows her whole at her welcome with the %s face, posed %j, in the box of her whole",
    (face, pose: LianaPose) => {
      const picture = lianaWelcoming("dark", face);

      expect(picture).toEqual(pictureOf(LIANA_WHOLE_VIEW, liana("dark", pose)));
    },
  );

  it.each(
    MODES.flatMap((mode) => [
      [mode, { gaze: { dx: -7, dy: 4 } }, 0] as const,
      [mode, { gaze: { dx: 7, dy: 4 } }, 1] as const,
    ]),
  )(
    "draws her in the %s mode looking at a choice, posed %j, matching her pinned marks",
    (mode, pose, index) => {
      const drawn = liana(mode, pose);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.liana.welcome[mode][index],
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
