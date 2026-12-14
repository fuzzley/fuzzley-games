import type { Round } from "../tray/falls";
import { scoredWave, withStatic } from "./scoring";

/** Returns a round of the lowest rows, top first, that cut nothing loose. */
function roundOf(rows: number): Round {
  return {
    rows: Array.from({ length: rows }, (_, place) => 16 - rows + place),
    cleared: [],
    falls: [],
  };
}

describe("scoredWave()", () => {
  it.each([
    [1, 100, 1],
    [2, 300, 3],
    [3, 600, 5],
    [4, 1000, 8],
  ])(
    "scores %i rows at once %i points at level 1 and adds %i static",
    (rows, score, gained) => {
      const wave = scoredWave(roundOf(rows), 1, 1);

      expect({ score: wave.score, static: wave.static }).toEqual({
        score,
        static: gained,
      });
    },
  );

  it("multiplies the points by the level and by the wave's place in its chain, adding 2 static from the second wave on", () => {
    const wave = scoredWave(roundOf(2), 3, 2);

    expect({ score: wave.score, static: wave.static }).toEqual({
      score: 1800,
      static: 5,
    });
  });

  it("scores more than 4 rows at once as 4", () => {
    const wave = scoredWave(roundOf(5), 1, 1);

    expect({ score: wave.score, static: wave.static }).toEqual({
      score: 1000,
      static: 8,
    });
  });

  it("keeps the round's rows, what they cleared and what fell", () => {
    const round = roundOf(1);

    const { rows, cleared, falls } = scoredWave(round, 1, 1);

    expect({ rows, cleared, falls }).toEqual(round);
  });
});

describe("withStatic()", () => {
  it.each([
    [0, 1, 1],
    [9, 3, 12],
    [11, 8, 12],
    [12, 2, 12],
  ])(
    "makes a meter of %i static with %i added hold %i, 12 at most",
    (meter, added, held) => {
      expect(withStatic(meter, added)).toBe(held);
    },
  );
});
