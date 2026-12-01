import { itemAt } from "@fz/core/records";
import { SMALL_LEVELS } from "../../testing/small_levels";
import { starsEarned, starsInReach, starsLeftAfter } from "./stars";

/** The first of the small levels, whose stars ask for 0, 2 and 4 moves to spare. */
const LEVEL = itemAt(SMALL_LEVELS, 0).data;

describe("starsEarned", () => {
  it.each([
    [0, 1],
    [1, 1],
    [2, 2],
    [4, 3],
  ])(
    "earns a level cleared with %i moves to spare %i stars",
    (spare, stars) => {
      expect(starsEarned(LEVEL, spare)).toBe(stars);
    },
  );
});

describe("starsInReach", () => {
  it.each([
    [5, 3],
    [4, 2],
    [3, 2],
    [2, 1],
    [1, 1],
  ])(
    "leaves a level in play with %i moves left the %i stars of clearing it with the next",
    (movesLeft, stars) => {
      expect(starsInReach(LEVEL, { outcome: "playing", movesLeft })).toBe(
        stars,
      );
    },
  );

  it("leaves a level cleared the stars it earned, by its moves to spare", () => {
    expect(starsInReach(LEVEL, { outcome: "cleared", movesLeft: 4 })).toBe(3);
  });

  it("leaves a level out of moves none", () => {
    expect(starsInReach(LEVEL, { outcome: "over", movesLeft: 0 })).toBe(0);
  });
});

describe("starsLeftAfter", () => {
  it("says the stars left to earn after a move that put one out of reach", () => {
    expect(
      starsLeftAfter(
        LEVEL,
        { outcome: "playing", movesLeft: 5 },
        { outcome: "playing", movesLeft: 4 },
      ),
    ).toBe(2);
  });

  it("says nothing after a move that put none out of reach", () => {
    expect(
      starsLeftAfter(
        LEVEL,
        { outcome: "playing", movesLeft: 4 },
        { outcome: "playing", movesLeft: 3 },
      ),
    ).toBeNull();
  });

  it("says nothing after a swap refused, which spends no move", () => {
    const game = { outcome: "playing", movesLeft: 5 } as const;

    expect(starsLeftAfter(LEVEL, game, game)).toBeNull();
  });

  it.each(["cleared", "over"] as const)(
    "says nothing after a move that left the level %s, which its card says",
    (outcome) => {
      expect(
        starsLeftAfter(
          LEVEL,
          { outcome: "playing", movesLeft: 1 },
          { outcome, movesLeft: 0 },
        ),
      ).toBeNull();
    },
  );
});
