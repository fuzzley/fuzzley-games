import { keysOf } from "@fz/core/records";
import { PINNED_TUNING } from "../../rules/tuning";
import { TUNED_DESIGN, type TunedNumbers } from "./tuned_numbers";
import { TUNING_SLIDERS, formatTuning, tuningLines } from "./tuning_menu";

/** Names a number the debug menu tunes. */
type TunedId = keyof TunedNumbers;

/** The files Copy the numbers writes for, as they are written, by their paths in the workspace, where copied lines are pasted back. */
const PINNED_FILES_TS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>(["/src/rules/tuning.ts", "/src/view/feel.ts"], {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, source]) => [path.slice(1), source]),
);

/** Every slider, by the number it tunes, for a case each. */
const EACH_SLIDER = TUNING_SLIDERS.map(
  (slider) => [slider.id, slider] as const,
);

/** Returns the slider of a number. */
function sliderOf(id: TunedId): (typeof TUNING_SLIDERS)[number] {
  const slider = TUNING_SLIDERS.find((each) => each.id === id);
  if (slider === undefined) throw new Error(`No slider tunes ${id}.`);
  return slider;
}

/**
 * Returns whether what Copy the numbers writes for a number moved alone, to
 * an end of its slider off the design's, is a comment naming a file and a
 * record, then the number's line, which a line of that record in that file is
 * there to be pasted over.
 */
function pastesBack(id: TunedId): boolean {
  const { least, most } = sliderOf(id);
  const [comment = "", line = "", ...more] = tuningLines({
    ...TUNED_DESIGN,
    [id]: most === TUNED_DESIGN[id] ? least : most,
  }).split("\n");
  const [, path = "", record = ""] = /^\/\/ (\S+), (\w+)$/u.exec(comment) ?? [];
  const recordOn =
    PINNED_FILES_TS[path]?.split(`export const ${record}:`)[1] ?? "";
  return (
    more.length === 0 &&
    line.startsWith(`  ${id}: `) &&
    recordOn.includes(`\n  ${id}: `)
  );
}

describe("TUNING_SLIDERS", () => {
  it("offers a slider for each number tuned, once, the rules' and then the feel's", () => {
    expect(TUNING_SLIDERS.map(({ id }) => id)).toEqual(keysOf(TUNED_DESIGN));
  });

  it("names each slider in words of its own, what it bears on first", () => {
    const names = TUNING_SLIDERS.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
    expect(
      names.filter((name) => !/^[A-Z][\w ']+: [\w ',]+$/u.test(name)),
    ).toEqual([]);
  });

  it.each(EACH_SLIDER.filter(([id]) => id !== "boltCornerEvery"))(
    "runs %s from a step above nothing, past the design's number, to three times it at the most",
    (id, { least, most, step }) => {
      expect(least).toBe(step);
      expect(TUNED_DESIGN[id]).toBeLessThanOrEqual(most);
      expect(most).toBeLessThanOrEqual(3 * TUNED_DESIGN[id] + step / 2);
    },
  );

  it.each<[TunedId, number]>([
    ["landShrink", 1],
    ["hurryShrink", 1],
    ["hurryLeast", 1],
    ["drowsySlide", 1],
    ["drowsyLoss", 1],
    ["firstTumbleShare", 1],
    ["puffAlpha", 1],
    ["boltJagLeast", 1],
    ["napperLift", 1.5],
    ["sinkerBoost", 0.75],
    ["staticMs", 36_000],
    ["sparksUp", 3],
  ])("runs %s to %d", (id, most) => {
    expect(sliderOf(id).most).toBe(most);
  });

  it("starts the room between a bolt's corners where a frame still fills one in time", () => {
    expect(sliderOf("boltCornerEvery").least).toBe(0.05);
  });

  it.each(EACH_SLIDER)(
    "starts %s at the design's number, on one of its steps",
    (id, { least, step }) => {
      const steps = (TUNED_DESIGN[id] - least) / step;

      expect(steps).toBeCloseTo(Math.round(steps), 6);
    },
  );

  it.each<[TunedId, number]>([
    ["staticMs", 100],
    ["landY", 0.01],
    ["rockMs", 0.1],
    ["bandPoints", 1],
    ["yawnFromWave", 1],
    ["tufts", 1],
  ])("steps %s by %d", (id, step) => {
    expect(sliderOf(id).step).toBe(step);
  });

  it("steps each count, wave and number of points of the rules by whole ones", () => {
    const whole = keysOf(PINNED_TUNING).filter((id) =>
      /(?:FromWave|LastWave|EveryWaves|Points|Sparks|Few|Up|UpMost|bands|Times)$/u.test(
        id,
      ),
    );

    expect(whole.filter((id) => sliderOf(id).step % 1 !== 0)).toEqual([]);
  });
});

describe("formatTuning", () => {
  it.each<[TunedId, number, string]>([
    ["pushMs", 800, "800 ms"],
    ["landMsPerSpark", 1900, "1900 ms"],
    ["landY", 1.45, "1.45 widths"],
    ["slideSpeed", 6, "6 widths/s"],
    ["yawnSpeedPerWave", 0.025, "0.025"],
    ["rockDegrees", 16, "16°"],
    ["tuftFall", 0.6, "0.6 widths/s²"],
    ["puffGrowth", 1.5, "1.5/s"],
    ["landShrink", 0.94, "0.94"],
    ["bands", 5, "5"],
  ])("writes %s at %d as %s", (id, value, written) => {
    expect(formatTuning(id, value)).toBe(written);
  });
});

describe("tuningLines", () => {
  it("says no number has moved at the design's numbers", () => {
    expect(tuningLines(TUNED_DESIGN)).toBe(
      "// src/: no number moved off the design's",
    );
  });

  it("writes each number moved as its file writes it, under a comment naming the file and its record", () => {
    expect(
      tuningLines({
        ...TUNED_DESIGN,
        shake: 0.2,
        yawnSpeed: 2.5,
        slideSpeed: 7,
      }),
    ).toBe(
      [
        "// src/rules/tuning.ts, PINNED_TUNING",
        "  slideSpeed: 7,",
        "  yawnSpeed: 2.5,",
        "",
        "// src/view/feel.ts, PINNED_FEEL",
        "  shake: 0.2,",
      ].join("\n"),
    );
  });

  it("names over each number moved the file and record holding its line to paste over", () => {
    expect(keysOf(TUNED_DESIGN).filter((id) => !pastesBack(id))).toEqual([]);
  });
});
