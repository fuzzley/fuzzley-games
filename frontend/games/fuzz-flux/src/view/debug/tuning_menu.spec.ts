import { keysOf } from "@fz/core/records";
import AFTER_AND_AUDIO_TS from "../timeline/config/feel/after_and_audio.ts?raw";
import DESIGN_MOTION_TS from "../timeline/config/feel/design_motion.ts?raw";
import ELEMENTS_TS from "../timeline/config/feel/elements.ts?raw";
import IDLE_AND_CHORDS_TS from "../timeline/config/feel/idle_and_chords.ts?raw";
import LIMITS_AND_PACE_TS from "../timeline/config/feel/limits_and_pace.ts?raw";
import SPECIALS_TS from "../timeline/config/feel/specials.ts?raw";
import WAVE_DETAILS_TS from "../timeline/config/feel/wave_details.ts?raw";
import { FEEL, type FeelTuning } from "../timeline/config/feel";
import { TUNING_SLIDERS, formatTuning, tuningLines } from "./tuning_menu";

/** All feel slice sources, kept separate so each key can be verified to live in exactly one slice. */
const FEEL_SLICES: readonly string[] = [
  DESIGN_MOTION_TS,
  LIMITS_AND_PACE_TS,
  WAVE_DETAILS_TS,
  SPECIALS_TS,
  ELEMENTS_TS,
  AFTER_AND_AUDIO_TS,
  IDLE_AND_CHORDS_TS,
];

/** Returns the slider of a number of the feel. */
function sliderOf(id: keyof FeelTuning): (typeof TUNING_SLIDERS)[number] {
  const slider = TUNING_SLIDERS.find((each) => each.id === id);
  if (slider === undefined) {
    throw new Error(`No slider tunes ${id}.`);
  }
  return slider;
}

describe("TUNING_SLIDERS", () => {
  it("offers a slider for each number of the feel, once, in its order", () => {
    expect(TUNING_SLIDERS.map(({ id }) => id)).toEqual(keysOf(FEEL));
  });

  it("names each slider in words of its own", () => {
    const names = TUNING_SLIDERS.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((name) => !/^[A-Z2][\w ',:-]+$/.test(name))).toEqual(
      [],
    );
  });

  it.each<[keyof FeelTuning, string]>([
    ["pickUpMs", "Pick up: time"],
    ["refusedReach", "Refused swap: reach"],
    ["fallWaitMs", "Wait before the fall"],
    ["laneGapMs", "Columns and stacks: a column"],
    ["shakeTwoPuffersPx", "Shake: 2 puffers"],
  ])("names %s as the design's moment: %s", (id, name) => {
    expect(sliderOf(id).name).toBe(name);
  });

  it.each(TUNING_SLIDERS.map((slider) => [slider.id, slider] as const))(
    "runs %s from a step above nothing, past the design's number, to three times it at the most",
    (id, { least, most, step }) => {
      expect(least).toBe(step);
      expect(FEEL[id]).toBeLessThanOrEqual(most);
      expect(most).toBeLessThanOrEqual(3 * FEEL[id] + step / 2);
    },
  );

  it.each<[keyof FeelTuning, number]>([
    ["pickUpMs", 360],
    ["shakeMadePx", 7.5],
    ["hintHops", 6],
    ["lessMotionFluff", 0.75],
    ["refusedReach", 1],
    ["runInFadeFrom", 1],
    ["handGoesFrom", 1],
    ["handOpacity", 1],
    ["chordThirdVolume", 1],
  ])("runs %s to %d", (id, most) => {
    expect(sliderOf(id).most).toBe(most);
  });

  // The refused swap's reach, a third of the way, lies on no step.
  it.each(
    TUNING_SLIDERS.filter(({ id }) => id !== "refusedReach").map(
      (slider) => [slider.id, slider] as const,
    ),
  )(
    "starts %s at the design's number, on one of its steps",
    (id, { least, step }) => {
      const steps = (FEEL[id] - least) / step;

      expect(steps).toBeCloseTo(Math.round(steps), 6);
    },
  );

  it.each<[keyof FeelTuning, number]>([
    ["pickUpMs", 1],
    ["hintWaitMs", 100],
    ["pickUpScale", 0.01],
    ["pufferBreath", 0.001],
    ["shakeTwoPuffersPx", 0.1],
    ["hintHops", 1],
    ["mostZaps", 1],
    ["burrInBunchTufts", 1],
    ["burrOffTufts", 1],
    ["lowMovesLeft", 1],
    ["mostLooseBits", 10],
    ["twoFrizzballsRing", 0.01],
    ["staticStep", 0.01],
  ])("steps %s by %d", (id, step) => {
    expect(sliderOf(id).step).toBe(step);
  });
});

describe("formatTuning", () => {
  it.each<[keyof FeelTuning, number, string]>([
    ["pickUpMs", 120, "120 ms"],
    ["shakeMadePx", 2.5, "2.5 px"],
    ["swipeSquares", 0.4, "0.4 squares"],
    ["pickUpScale", 1.14, "1.14"],
    ["refusedReach", 1 / 3, "0.33"],
    ["hintHops", 2, "2"],
  ])("writes %s at %d as %s", (id, value, written) => {
    expect(formatTuning(id, value)).toBe(written);
  });
});

describe("tuningLines", () => {
  it("says no number has moved, under the folder's comment, at the design's feel", () => {
    expect(tuningLines(FEEL)).toBe(
      "// src/view/timeline/config/feel/: no number moved off the design's",
    );
  });

  it("writes each number moved off the design's as its slice writes it, in its order, under the folder's comment", () => {
    expect(tuningLines({ ...FEEL, hopScale: 1.5, pickUpMs: 130.0000001 })).toBe(
      [
        "// src/view/timeline/config/feel/",
        "  pickUpMs: 130,",
        "  hopScale: 1.5,",
      ].join("\n"),
    );
  });

  it("says no number has moved where one has moved less than its slider shows", () => {
    expect(tuningLines({ ...FEEL, pickUpMs: 120.0000001 })).toBe(
      tuningLines(FEEL),
    );
  });

  it("finds a line in exactly one feel slice for each number to paste over", () => {
    expect(
      keysOf(FEEL).filter(
        (id) =>
          FEEL_SLICES.filter((source) => source.includes(`\n  ${id}: `))
            .length !== 1,
      ),
    ).toEqual([]);
  });
});
