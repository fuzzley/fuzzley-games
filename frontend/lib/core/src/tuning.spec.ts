import {
  type FeelFile,
  type TunedFeel,
  feelWords,
  lastPlaceOf,
  roundedTo,
} from "./tuning";

/** Names a number of the feel these specs tune. */
type Id = "waitMs" | "scale" | "hops" | "reach" | "dip" | "dim" | "turn";

/** The feel's numbers as designed: a time, a scale, a count, a third, two shares, one of three places, and a turn below 0. */
const DESIGN: Readonly<Record<Id, number>> = {
  waitMs: 120,
  scale: 1.14,
  hops: 2,
  reach: 1 / 3,
  dip: 0.965,
  dim: 0.12,
  turn: -15,
};

/** The files the feel is spread from, in its order. */
const FILES: readonly FeelFile<Id>[] = [
  {
    path: "src/feel/motion.ts",
    record: "MOTION_FEEL",
    ids: ["waitMs", "scale", "hops"],
  },
  {
    path: "src/feel/look.ts",
    record: "LOOK_FEEL",
    ids: ["reach", "dip", "dim", "turn"],
  },
];

/** The name each number's slider shows. */
const NAMES: Readonly<Record<Id, string>> = {
  waitMs: "Wait: time",
  scale: "Swell: size",
  hops: "Hop: how many",
  reach: "Hop: reach",
  dip: "Dip: how deep",
  dim: "Dip: how dim",
  turn: "Turn: how far",
};

/** The feel, its sliders stepping as their ranges alone give. */
const FEEL: TunedFeel<Id> = {
  design: DESIGN,
  folder: "src/feel/",
  files: FILES,
  names: NAMES,
  mostTimes: 3,
  isShare: (id) => id === "dip" || id === "dim",
  countsWhole: (id) => id === "hops",
};

/** The feel's words, its sliders stepping as their ranges alone give. */
const WORDS = feelWords(FEEL);

/** The feel's words, each design's number on one of its slider's steps, to four places at the finest. */
const ON_STEPS = feelWords({
  ...FEEL,
  placeOf: (value) => lastPlaceOf(value, -4),
});

describe("feelWords", () => {
  describe("sliderOf", () => {
    it("names a number's slider in the feel's words, by its id", () => {
      expect(WORDS.sliderOf("hops")).toMatchObject({
        id: "hops",
        name: "Hop: how many",
      });
    });

    it.each<[Id, number, number]>([
      ["waitMs", 1, 360],
      ["scale", 0.01, 3.42],
      ["hops", 1, 6],
    ])(
      "runs %s from a step above nothing to three times the design's number: %s to %s",
      (id, least, most) => {
        expect(WORDS.sliderOf(id)).toMatchObject({ least, most });
      },
    );

    it("runs to as many times the design's number as the feel says", () => {
      const words = feelWords({ ...FEEL, mostTimes: 2 });

      expect(words.sliderOf("waitMs").most).toBe(240);
    });

    it.each<[Id, number]>([
      ["dip", 1],
      ["dim", 0.36],
    ])("runs %s, a share, to all of it at the most: %s", (id, most) => {
      expect(WORDS.sliderOf(id).most).toBe(most);
    });

    it("runs a number below 0 from three times it to as far the other way", () => {
      expect(WORDS.sliderOf("turn")).toMatchObject({ least: -45, most: 45 });
    });

    it.each<[Id, number]>([
      ["waitMs", 1],
      ["scale", 0.01],
      ["turn", 0.1],
    ])(
      "steps %s by the power of ten that crosses three times its size in a hundred steps or more: %s",
      (id, step) => {
        expect(WORDS.sliderOf(id).step).toBe(step);
      },
    );

    it("steps a count a whole one at a time, where its range would step it finer", () => {
      expect(WORDS.sliderOf("hops").step).toBe(1);
    });

    it("steps a number as its range gives where the feel gives no place of its last figure, though the design's number lies between two steps", () => {
      expect(WORDS.sliderOf("dip").step).toBe(0.01);
    });

    it("steps a number finer, where the feel gives the place of its last figure, for the design's number to lie on a step", () => {
      expect(ON_STEPS.sliderOf("dip").step).toBe(0.001);
    });

    it.each<[Id, number]>([
      ["waitMs", 1],
      ["scale", 0.01],
      ["hops", 1],
    ])(
      "steps %s, which already lies on a step of its range, as its range gives, by %s",
      (id, step) => {
        expect(ON_STEPS.sliderOf(id).step).toBe(step);
      },
    );
  });

  describe("writtenOf", () => {
    it.each<[Id, number, string]>([
      ["waitMs", 120.0000001, "120"],
      ["scale", 1.14321, "1.14"],
      ["hops", 2, "2"],
      ["turn", -5.04, "-5"],
    ])("writes %s at %s as %s, to its slider's step", (id, value, written) => {
      expect(WORDS.writtenOf(id, value)).toBe(written);
    });

    it("writes a number to the finer step the design's number needs", () => {
      expect(ON_STEPS.writtenOf("dip", 0.9654)).toBe("0.965");
    });
  });

  describe("tuningLines", () => {
    it("says no number has moved, naming the feel's folder, at the design's feel", () => {
      expect(WORDS.tuningLines(DESIGN)).toBe(
        "// src/feel/: no number moved off the design's",
      );
    });

    it("writes each number moved as its file writes it, under a comment naming the file and its record, file by file in the feel's order", () => {
      expect(
        WORDS.tuningLines({
          ...DESIGN,
          turn: -4.5,
          scale: 1.5,
          waitMs: 130.0000001,
        }),
      ).toBe(
        [
          "// src/feel/motion.ts, MOTION_FEEL",
          "  waitMs: 130,",
          "  scale: 1.5,",
          "",
          "// src/feel/look.ts, LOOK_FEEL",
          "  turn: -4.5,",
        ].join("\n"),
      );
    });

    it("says no number has moved where one has moved less than its slider shows", () => {
      expect(WORDS.tuningLines({ ...DESIGN, waitMs: 120.0000001 })).toBe(
        WORDS.tuningLines(DESIGN),
      );
    });
  });
});

describe("lastPlaceOf", () => {
  it.each([
    [420, 1],
    [400, 2],
    [0.965, -3],
    [1 / 3, -4],
  ])(
    "puts the last figure of %s at the power of ten %s, to four places at the finest",
    (value, place) => {
      expect(lastPlaceOf(value, -4)).toBe(place);
    },
  );
});

describe("roundedTo", () => {
  it.each([
    [0.0712345, 0.001, 0.071],
    [130.0000001, 1, 130],
    [1234.4, 100, 1234],
    [-2.16, 0.1, -2.2],
  ])("rounds %s to the places of %s: %s", (value, step, rounded) => {
    expect(roundedTo(value, step)).toBe(rounded);
  });

  it.each([-6, -5, -4, -3, -2, -1, 0, 1, 2])(
    "rounds to the places of a step of ten to the power %i, as a feel's step may be",
    (place) => {
      expect(roundedTo(1.23456789, 10 ** place)).toBe(
        Number((1.23456789).toFixed(Math.max(0, -place))),
      );
    },
  );

  it.each([0.25, 0.5, 2, 0, -0.1])(
    "refuses a step of %s, which is no power of ten",
    (step) => {
      expect(() => roundedTo(0.3, step)).toThrow(RangeError);
    },
  );
});
