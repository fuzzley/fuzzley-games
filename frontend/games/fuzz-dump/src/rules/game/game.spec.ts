import { shapesAt } from "../crowd/deal";
import { entryOf } from "./arrival";
import { newGame } from "./game";

/** Seeds across the range a run's numbers give, 0 and negatives among them. */
const SEEDS = [
  0,
  -1,
  -2147483648,
  2147483647,
  ...Array.from({ length: 60 }, (_, at) => at * 7919 + 1),
];

describe("newGame()", () => {
  it("starts every seed on an empty tray, with no fuzzball anywhere", () => {
    const filled = SEEDS.filter((seed) =>
      newGame(seed).tray.some((cell) => cell !== null),
    );

    expect(filled).toEqual([]);
  });

  it("brings the first clump in where shapes come in", () => {
    const games = SEEDS.map((seed) => newGame(seed));

    expect({
      none: games.filter(({ clump }) => clump === null).length,
      clumps: games.map(({ clump }) => clump),
    }).toEqual({
      none: 0,
      clumps: games.map(({ clump }) => clump && entryOf(clump.shape)),
    });
  });

  it("deals the first clump and the next from level 1's set, the rest of it left in the crowd", () => {
    const dealt = SEEDS.map((seed) => {
      const { clump, next, crowd } = newGame(seed);
      return [clump?.shape, next, ...crowd].sort();
    });

    expect(dealt).toEqual(SEEDS.map(() => [...shapesAt(1)].sort()));
  });

  it("brings the crowd's first draw in and keeps its second to come next, as the sketch deals", () => {
    const dealt = [7, 2].map((seed) => {
      const { clump, next, crowd } = newGame(seed);
      return { clump: clump?.shape, next, crowd };
    });

    // As the design's sketch deals at the same seeds.
    expect(dealt).toEqual([
      { clump: "stick-3", next: "elbow", crowd: ["square", "stick-4", "tee"] },
      { clump: "stick-4", next: "elbow", crowd: ["stick-3", "square", "tee"] },
    ]);
  });

  it("starts at level 1 with nothing scored, kept or counted, two numbers drawn from its seed", () => {
    const { tray, clump, crowd, next, ...counts } = newGame(42);

    expect(counts).toEqual({
      pocket: null,
      pocketUsed: false,
      score: 0,
      rows: 0,
      level: 1,
      static: 0,
      clumps: 0,
      shakes: 0,
      holesShaken: 0,
      nextId: 1,
      seed: 42,
      draws: 2,
      relaxed: false,
      over: false,
    });
  });

  it("deals alike for a seed, every time", () => {
    const first = newGame(5);
    const again = newGame(5);

    expect([again.clump, again.next, again.crowd]).toEqual([
      first.clump,
      first.next,
      first.crowd,
    ]);
  });
});
