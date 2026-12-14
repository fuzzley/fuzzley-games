import { keysOf, recordOf } from "@fz/core/records";
import { TOUCH_FEEL } from "../input/touch";
import { PINNED_LIFE_FEEL } from "../life/life_feel";
import { TUNING_SLIDERS, formatTuning, tuningLines } from "./tuning_menu";
import {
  FEEL_DESIGN,
  TIMING_DESIGN,
  TUNED_DESIGN,
  type TunedNumbers,
} from "./tuned_numbers";

/** Names a number the debug menu tunes. */
type TunedId = keyof TunedNumbers;

/** The files Copy the numbers writes for, as they are written, by their paths in the workspace, where copied lines are pasted back. */
const PINNED_FILES_TS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>(
      [
        "/src/rules/timing.ts",
        "/src/view/debug/tuned_numbers.ts",
        "/src/view/timeline/feel.ts",
        "/src/view/input/touch.ts",
        "/src/view/life/life_feel.ts",
      ],
      { query: "?raw", import: "default", eager: true },
    ),
  ).map(([path, source]) => [path.slice(1), source]),
);

/** The record each number is written in, by its own name. */
const RECORD_OF: Readonly<Record<TunedId, string>> = {
  ...recordOf(keysOf(TIMING_DESIGN), () => "PINNED_TIMING"),
  ...recordOf(keysOf(FEEL_DESIGN), () => "PINNED_FEEL"),
  ...recordOf(keysOf(TOUCH_FEEL), () => "TOUCH_FEEL"),
  ...recordOf(keysOf(PINNED_LIFE_FEEL), () => "PINNED_LIFE_FEEL"),
};

/** The keys written for each number that makes a table or a record of numbers, rather than being written by its own name. */
const WRITTEN_AS: Readonly<Partial<Record<TunedId, readonly string[]>>> = {
  fallFirstMs: ["PINNED_TIMING.fallMsByLevel", "TIMING_DESIGN.fallFirstMs"],
  fallEachLevel: ["PINNED_TIMING.fallMsByLevel", "TIMING_DESIGN.fallEachLevel"],
  groupFallBaseMs: [
    "PINNED_TIMING.groupFallMsByRows",
    "TIMING_DESIGN.groupFallBaseMs",
  ],
  groupFallPerRowMs: [
    "PINNED_TIMING.groupFallMsByRows",
    "TIMING_DESIGN.groupFallPerRowMs",
  ],
  groupFallPower: [
    "PINNED_TIMING.groupFallMsByRows",
    "TIMING_DESIGN.groupFallPower",
  ],
  blinkMs: ["PINNED_FEEL.blink"],
  blinkLeastMs: ["PINNED_FEEL.blink"],
  blinkMostMs: ["PINNED_FEEL.blink"],
  rowShake3CssPx: ["PINNED_FEEL.rowShakeCssPx"],
  rowShake4CssPx: ["PINNED_FEEL.rowShakeCssPx"],
};

/** Returns the slider of a number. */
function sliderOf(id: TunedId): (typeof TUNING_SLIDERS)[number] {
  const slider = TUNING_SLIDERS.find((each) => each.id === id);
  if (slider === undefined) {
    throw new Error(`No slider tunes ${id}.`);
  }
  return slider;
}

/**
 * Returns the keys Copy the numbers writes for a number moved alone, to an
 * end of its slider off the design's number, each by its record, or the
 * line itself where the record its block's comment names, in the file it
 * names, has no such key to paste it over.
 */
function keysWritten(id: TunedId): readonly string[] {
  const { least, most } = sliderOf(id);
  const lines = tuningLines({
    ...TUNED_DESIGN,
    [id]: most === TUNED_DESIGN[id] ? least : most,
  });
  return lines.split("\n\n").flatMap((block) => {
    const [comment = "", ...keyLines] = block.split("\n");
    const [, path = "", record = ""] =
      /^\/\/ (\S+), (\w+)$/u.exec(comment) ?? [];
    const recordOn =
      PINNED_FILES_TS[path]?.split(`export const ${record}:`)[1] ?? "";
    return keyLines.map((line) => {
      const [, key = ""] = /^ {2}(\w+): \S/u.exec(line) ?? [];
      return recordOn.includes(`\n  ${key}: `) ? `${record}.${key}` : line;
    });
  });
}

/** Every slider, by the number it tunes, for a case each. */
const EACH_SLIDER = TUNING_SLIDERS.map(
  (slider) => [slider.id, slider] as const,
);

describe("TUNING_SLIDERS", () => {
  it("offers a slider for each number tuned, once", () => {
    const ids = TUNING_SLIDERS.map(({ id }) => id);

    expect([...ids].sort()).toEqual([...keysOf(TUNED_DESIGN)].sort());
  });

  it.each<{ from: TunedId; next: readonly TunedId[] }>([
    { from: "fallFirstMs", next: ["fallEachLevel", "softRowMs"] },
    {
      from: "beforeFallMs",
      next: [
        "groupFallBaseMs",
        "groupFallPerRowMs",
        "groupFallPower",
        "betweenWavesMs",
      ],
    },
    {
      from: "nodOffTailMs",
      next: ["blinkMs", "blinkLeastMs", "blinkMostMs", "glideMs"],
    },
    {
      from: "chainAbove",
      next: ["rowShake3CssPx", "rowShake4CssPx", "shakeCssPx"],
    },
    { from: "lessMotionFluff", next: ["tapTravelCss"] },
    { from: "pocketSquares", next: ["glance"] },
  ])(
    "offers the numbers file by file, a table's in its key's place: $from, then $next",
    ({ from, next }) => {
      const ids = TUNING_SLIDERS.map(({ id }) => id);
      const at = ids.indexOf(from);

      expect(ids.slice(at + 1, at + 1 + next.length)).toEqual(next);
    },
  );

  it("names each slider in words of its own, its moment first", () => {
    const names = TUNING_SLIDERS.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
    expect(
      names.filter((name) => !/^[A-Z][\w ',-]+: [\w ',-]+$/u.test(name)),
    ).toEqual([]);
  });

  it.each(EACH_SLIDER)(
    "runs %s from a step above nothing, past the design's number, to three times it at the most",
    (id, { least, most, step }) => {
      expect(least).toBe(step);
      expect(TUNED_DESIGN[id]).toBeLessThanOrEqual(most);
      expect(most).toBeLessThanOrEqual(3 * TUNED_DESIGN[id] + step / 2);
    },
  );

  it.each<[TunedId, number]>([
    ["fallEachLevel", 1],
    ["dropWeight", 1],
    ["squeeze", 0.42],
    ["hopMs", 450],
    ["dozeAfterMs", 54_000],
  ])("runs %s to %d", (id, most) => {
    expect(sliderOf(id).most).toBe(most);
  });

  it.each(EACH_SLIDER.filter(([id]) => id !== "tumbleTurnPerRow"))(
    "starts %s at the design's number, on one of its steps",
    (id, { least, step }) => {
      const steps = (TUNED_DESIGN[id] - least) / step;

      expect(steps).toBeCloseTo(Math.round(steps), 6);
    },
  );

  it.each<[TunedId, number]>([
    ["fallFirstMs", 10],
    ["fallEachLevel", 0.01],
    ["groupFallPower", 0.01],
    ["shakeStopCssPx", 0.001],
    ["tumbleTurnPerRow", 0.001],
    ["mostTufts", 1],
    ["settleRestarts", 1],
    ["dozeUnder", 1],
  ])("steps %s by %d", (id, step) => {
    expect(sliderOf(id).step).toBe(step);
  });
});

describe("formatTuning", () => {
  it.each<[TunedId, number, string]>([
    ["hopMs", 150, "150 ms"],
    ["shakeCssPx", 7, "7 px"],
    ["tapTravelCss", 10, "10 px"],
    ["pocketSquares", 1.5, "1.5 squares"],
    ["turnScale", 0.88, "0.88"],
    ["hopRise", 0.5, "0.5 squares"],
    ["tuftFall", 0.9, "0.9 squares/s²"],
    ["tumbleTurnPerRow", Math.PI / 2, "1.571 rad"],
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

  it("writes nothing for a number moved by less than its step", () => {
    expect(tuningLines({ ...TUNED_DESIGN, hopMs: 150.01 })).toBe(
      "// src/: no number moved off the design's",
    );
  });

  it("writes each number moved as its file writes it, under a comment naming the file and its record, file by file", () => {
    expect(
      tuningLines({
        ...TUNED_DESIGN,
        landingBlinkMs: 60,
        hopMs: 200,
        settleMs: 400,
        squash: 0.25,
      }),
    ).toBe(
      [
        "// src/rules/timing.ts, PINNED_TIMING",
        "  settleMs: 400,",
        "  hopMs: 200,",
        "",
        "// src/view/timeline/feel.ts, PINNED_FEEL",
        "  squash: 0.25,",
        "",
        "// src/view/life/life_feel.ts, PINNED_LIFE_FEEL",
        "  landingBlinkMs: 60,",
      ].join("\n"),
    );
  });

  it("writes a table a number moved whole, as the clock's file writes it, and the number where the menu starts it from", () => {
    expect(tuningLines({ ...TUNED_DESIGN, fallFirstMs: 900 })).toBe(
      [
        "// src/rules/timing.ts, PINNED_TIMING",
        "  fallMsByLevel: [900, 756, 635, 533, 448, 376, 316, 266, 223, 187, 157, 132, 111, 93, 78],",
        "",
        "// src/view/debug/tuned_numbers.ts, TIMING_DESIGN",
        "  fallFirstMs: 900,",
      ].join("\n"),
    );
  });

  it("writes the blink and the board's shake whole, as the feel's file writes them", () => {
    expect(
      tuningLines({ ...TUNED_DESIGN, blinkMs: 100, rowShake4CssPx: 6 }),
    ).toBe(
      [
        "// src/view/timeline/feel.ts, PINNED_FEEL",
        "  blink: { blinkMs: 100, blinkLeastMs: 3000, blinkMostMs: 8000 },",
        "  rowShakeCssPx: [0, 0, 2.5, 6],",
      ].join("\n"),
    );
  });

  it.each(EACH_SLIDER)(
    "writes %s moved alone as the lines of its records' keys, to be pasted back",
    (id) => {
      expect(keysWritten(id)).toEqual(
        WRITTEN_AS[id] ?? [`${RECORD_OF[id]}.${id}`],
      );
    },
  );
});
