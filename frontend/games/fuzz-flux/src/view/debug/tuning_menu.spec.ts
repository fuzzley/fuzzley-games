import { keysOf } from "@fz/core/records";
import { FEEL, type FeelTuning } from "../timeline/config/feel";
import { TUNING_SLIDERS, formatTuning, tuningLines } from "./tuning_menu";

/** The files of `FEEL`'s folder as they are written, by their paths in the workspace, where copied lines are pasted back. */
const FEEL_FILES_TS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../timeline/config/feel/*.ts", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, source]) => [path.replace("../", "src/view/"), source]),
);

/** Returns the slider of a number of the feel. */
function sliderOf(id: keyof FeelTuning): (typeof TUNING_SLIDERS)[number] {
  const slider = TUNING_SLIDERS.find((each) => each.id === id);
  if (slider === undefined) {
    throw new Error(`No slider tunes ${id}.`);
  }
  return slider;
}

/**
 * Returns whether what Copy the numbers writes for a number moved alone, to
 * the far end of its slider, is a comment naming a file and a record, then
 * the number's line, which a line of that record in that file is there to be
 * pasted over.
 */
function pastesBack(id: keyof FeelTuning): boolean {
  const [comment = "", line = ""] = tuningLines({
    ...FEEL,
    [id]: sliderOf(id).most,
  }).split("\n");
  const [, path = "", record = ""] = /^\/\/ (\S+), (\w+)$/u.exec(comment) ?? [];
  const recordOn =
    FEEL_FILES_TS[path]?.split(`export const ${record}:`)[1] ?? "";
  return line.startsWith(`  ${id}: `) && recordOn.includes(`\n  ${id}: `);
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
  it("says no number has moved, naming the feel's folder, at the design's feel", () => {
    expect(tuningLines(FEEL)).toBe(
      "// src/view/timeline/config/feel/: no number moved off the design's",
    );
  });

  it("writes each number moved off the design's as its file writes it, under a comment naming the file and its record, file by file in `FEEL`'s order", () => {
    expect(
      tuningLines({
        ...FEEL,
        flightAfterMs: 60,
        hopScale: 1.5,
        pickUpMs: 130.0000001,
      }),
    ).toBe(
      [
        "// src/view/timeline/config/feel/design_motion.ts, DESIGN_MOTION_FEEL",
        "  pickUpMs: 130,",
        "  hopScale: 1.5,",
        "",
        "// src/view/timeline/config/feel/elements.ts, ELEMENTS_FEEL",
        "  flightAfterMs: 60,",
      ].join("\n"),
    );
  });

  it("says no number has moved where one has moved less than its slider shows", () => {
    expect(tuningLines({ ...FEEL, pickUpMs: 120.0000001 })).toBe(
      tuningLines(FEEL),
    );
  });

  it("names over each number moved the file and record holding its line to paste over", () => {
    expect(keysOf(FEEL).filter((id) => !pastesBack(id))).toEqual([]);
  });
});
