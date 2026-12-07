import { keysOf } from "@fz/core/records";
import DRESSING_FEEL_TS from "../moment/feel/dressing.ts?raw";
import EFFECTS_FEEL_TS from "../moment/feel/effects.ts?raw";
import FUR_FEEL_TS from "../moment/feel/fur.ts?raw";
import ROOM_FEEL_TS from "../moment/feel/room.ts?raw";
import VISITS_FEEL_TS from "../moment/feel/visits.ts?raw";
import { FEEL, type FeelTuning } from "../moment/feel";
import { TUNING_SLIDERS, formatTuning, tuningLines } from "./tuning_menu";

/** Every domain slice source of `FEEL`, where pasted tuning lines live. */
const FEEL_SLICES_TS = [
  DRESSING_FEEL_TS,
  FUR_FEEL_TS,
  VISITS_FEEL_TS,
  ROOM_FEEL_TS,
  EFFECTS_FEEL_TS,
].join("\n");

/** Returns the slider of a number of the feel. */
function sliderOf(id: keyof FeelTuning): (typeof TUNING_SLIDERS)[number] {
  const slider = TUNING_SLIDERS.find((each) => each.id === id);
  if (slider === undefined) {
    throw new Error(`No slider tunes ${id}.`);
  }
  return slider;
}

/** Every slider, by the number it tunes, for a case each. */
const EACH_SLIDER = TUNING_SLIDERS.map(
  (slider) => [slider.id, slider] as const,
);

describe("TUNING_SLIDERS", () => {
  it("offers a slider for each number of the feel, once, in its order", () => {
    expect(TUNING_SLIDERS.map(({ id }) => id)).toEqual(keysOf(FEEL));
  });

  it("names each slider in words of its own, its moment first", () => {
    const names = TUNING_SLIDERS.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
    expect(
      names.filter((name) => !/^[A-Z][\w ',-]+: [\w ',-]+$/.test(name)),
    ).toEqual([]);
  });

  it.each<[keyof FeelTuning, string]>([
    ["pressMs", "Tile pressed: dip time"],
    ["holdALevelMs", "Hold: time a level"],
    ["doneLateFluff", "Done fluff, second burst: tufts with no star"],
    ["swingRadianMs", "Answer, swing: radian time"],
  ])("names %s for its moment: %s", (id, name) => {
    expect(sliderOf(id).name).toBe(name);
  });

  it.each(EACH_SLIDER.filter(([id]) => FEEL[id] > 0))(
    "runs %s from a step above nothing, past the design's number, to three times it at the most",
    (id, { least, most, step }) => {
      expect(least).toBe(step);
      expect(FEEL[id]).toBeLessThanOrEqual(most);
      expect(most).toBeLessThanOrEqual(3 * FEEL[id] + step / 2);
    },
  );

  it.each<[keyof FeelTuning, number, number]>([
    ["hopInTurn", -15, 15],
    ["crackleFirstAt", -210, 210],
    ["starFirstX", -2.16, 2.16],
  ])(
    "runs %s, below 0, from three times it to as far the other way",
    (id, least, most) => {
      expect([sliderOf(id).least, sliderOf(id).most]).toEqual([least, most]);
    },
  );

  it.each<[keyof FeelTuning, number]>([
    ["pressMs", 270],
    ["holdMostMs", 180_000],
    ["chargeMost", 10.05],
    ["trimmings", 36],
    ["holdSquash", 1],
    ["ringOpacity", 1],
    ["landLight", 1],
  ])("runs %s to %d", (id, most) => {
    expect(sliderOf(id).most).toBe(most);
  });

  it.each(EACH_SLIDER)(
    "starts %s at the design's number, on one of its steps",
    (id, { least, step }) => {
      const steps = (FEEL[id] - least) / step;

      expect(steps).toBeCloseTo(Math.round(steps), 6);
    },
  );

  it.each<[keyof FeelTuning, number]>([
    ["pressMs", 1],
    ["holdMostMs", 1000],
    ["pressDip", 0.001],
    ["holdSquash", 0.001],
    ["chargeMost", 0.01],
    ["hopInTurn", 0.1],
    ["trimmings", 1],
    ["doneFluffSeed", 1],
  ])("steps %s by %d", (id, step) => {
    expect(sliderOf(id).step).toBe(step);
  });
});

describe("formatTuning", () => {
  it.each<[keyof FeelTuning, number, string]>([
    ["flyMs", 240, "240 ms"],
    ["squash", 0.07, "0.07"],
    ["pressDip", 0.0712345, "0.071"],
    ["hopInTurn", -5, "-5"],
    ["trimmings", 12, "12"],
  ])("writes %s at %d as %s", (id, value, written) => {
    expect(formatTuning(id, value)).toBe(written);
  });
});

describe("tuningLines", () => {
  it("says no number has moved, under the slice folder's comment, at the design's feel", () => {
    expect(tuningLines(FEEL)).toBe(
      "// src/view/moment/feel/*.ts, FEEL slices: no number moved off the design's",
    );
  });

  it("writes each number moved off the design's as `FEEL`'s slices write it, in `FEEL`'s order, under the slice folder's comment", () => {
    expect(tuningLines({ ...FEEL, hopHeight: 24, pressMs: 100.0000001 })).toBe(
      [
        "// src/view/moment/feel/*.ts, FEEL slices",
        "  pressMs: 100,",
        "  hopHeight: 24,",
      ].join("\n"),
    );
  });

  it("says no number has moved where one has moved less than its slider shows", () => {
    expect(tuningLines({ ...FEEL, pressMs: 90.0000001 })).toBe(
      tuningLines(FEEL),
    );
  });

  it("finds a line in a `FEEL` slice for each number to paste over", () => {
    expect(
      keysOf(FEEL).filter((id) => !FEEL_SLICES_TS.includes(`\n  ${id}: `)),
    ).toEqual([]);
  });
});
