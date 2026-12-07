import { LEVELS, LEVEL_SETS, type LevelEntry } from "../rules/levels/levels";
import type { MoveRecord } from "../rules/move/record";
import { BASIC_MOVES } from "./fixtures/move_fixtures/basic";
import { ELEMENT_MOVES } from "./fixtures/move_fixtures/elements";
import { SPECIAL_MOVES } from "./fixtures/move_fixtures/specials";
import {
  CLEARS_ASKED,
  REPORT_API,
  type ReportDeal,
  askOf,
  carefulFiguresOf,
} from "./report_api";

/** Level 1's first deal as the report plays its players' games on it, dealt moves to spare. */
const OPEN_DEAL: ReportDeal = { level: 1, moves: 99, seed: 1 };

/** A deal of level 1 dealt too few moves for either player to clear it. */
const SHORT_DEAL: ReportDeal = { level: 1, moves: 5, seed: 2 };

/** Pinned target clear rates (times in 100) for every level of each set, first to last. */
const PINNED_ASKS: Readonly<Record<string, readonly number[]>> = {
  "warm-up": [99, 99, 98, 98, 98, 95, 92, 92, 80],
  "bricks-and-bars": [92, 86, 80, 90, 84, 76, 80, 74, 60],
  bedtime: [90, 80, 74, 86, 76, 74, 70, 70, 55],
  "windy-days": [90, 80, 80, 74, 70, 68, 70, 64, 50],
};

/** Pinned moves, deal seeds, and star move-spare thresholds for all 36 levels, keyed by level id. */
const PINNED_LEVEL_TARGETS: Readonly<
  Record<
    string,
    {
      readonly moves: number;
      readonly deals: readonly number[];
      readonly stars: readonly number[];
    }
  >
> = {
  "1": { moves: 14, deals: [1, 2, 4, 7, 8, 9, 10, 11], stars: [0, 4, 9] },
  "2": { moves: 18, deals: [1, 2, 3, 4, 5, 6, 7, 8], stars: [0, 5, 11] },
  "3": { moves: 17, deals: [1, 2, 3, 4, 5, 6, 7, 8], stars: [0, 5, 10] },
  "4": { moves: 16, deals: [1, 2, 3, 5, 6, 7, 8, 9], stars: [0, 5, 10] },
  "5": { moves: 19, deals: [1, 2, 4, 5, 6, 7, 8, 9], stars: [0, 6, 12] },
  "6": { moves: 11, deals: [2, 4, 7, 9, 10, 15, 16, 17], stars: [0, 4, 8] },
  "7": { moves: 17, deals: [9, 11, 13, 31, 21, 22, 28, 1], stars: [0, 4, 8] },
  "8": { moves: 16, deals: [1, 6, 11, 14, 16, 17, 18, 27], stars: [0, 5, 10] },
  "9": { moves: 18, deals: [4, 15, 21, 25, 34, 16, 23, 28], stars: [0, 4, 9] },
  "10": { moves: 14, deals: [1, 3, 6, 15, 16, 17, 19, 31], stars: [0, 4, 9] },
  "11": { moves: 17, deals: [2, 3, 7, 8, 20, 33, 38, 4], stars: [0, 5, 10] },
  "12": { moves: 17, deals: [1, 7, 8, 18, 28, 36, 2, 4], stars: [0, 4, 9] },
  "13": { moves: 13, deals: [2, 4, 6, 15, 21, 32, 36, 3], stars: [0, 4, 9] },
  "14": { moves: 19, deals: [9, 31, 34, 1, 4, 15, 17, 19], stars: [0, 4, 9] },
  "15": {
    moves: 21,
    deals: [7, 9, 18, 19, 21, 26, 30, 40],
    stars: [0, 4, 9],
  },
  "16": {
    moves: 18,
    deals: [6, 9, 17, 19, 21, 29, 30, 38],
    stars: [0, 5, 11],
  },
  "17": {
    moves: 18,
    deals: [10, 13, 6, 7, 8, 14, 22, 24],
    stars: [0, 3, 6],
  },
  "18": {
    moves: 21,
    deals: [1, 18, 20, 23, 30, 6, 11, 22],
    stars: [0, 5, 10],
  },
  "19": {
    moves: 22,
    deals: [1, 6, 12, 13, 16, 17, 19, 24],
    stars: [0, 7, 15],
  },
  "20": {
    moves: 26,
    deals: [8, 10, 13, 14, 20, 29, 33, 6],
    stars: [0, 8, 16],
  },
  "21": {
    moves: 24,
    deals: [1, 10, 15, 18, 21, 27, 29, 34],
    stars: [0, 7, 14],
  },
  "22": {
    moves: 16,
    deals: [29, 7, 10, 21, 26, 27, 2, 17],
    stars: [0, 4, 8],
  },
  "23": {
    moves: 16,
    deals: [16, 10, 13, 23, 25, 26, 28, 32],
    stars: [0, 4, 8],
  },
  "24": {
    moves: 16,
    deals: [2, 15, 20, 21, 31, 10, 13, 36],
    stars: [0, 5, 11],
  },
  "25": {
    moves: 29,
    deals: [17, 35, 39, 13, 14, 15, 21, 31],
    stars: [0, 7, 14],
  },
  "26": {
    moves: 28,
    deals: [1, 17, 3, 7, 14, 19, 20, 21],
    stars: [0, 8, 16],
  },
  "27": {
    moves: 17,
    deals: [7, 35, 3, 11, 12, 18, 26, 27],
    stars: [0, 4, 9],
  },
  "28": {
    moves: 16,
    deals: [2, 11, 14, 28, 29, 32, 36, 40],
    stars: [0, 4, 9],
  },
  "29": {
    moves: 24,
    deals: [1, 6, 11, 22, 24, 27, 34, 38],
    stars: [0, 7, 14],
  },
  "30": {
    moves: 17,
    deals: [6, 9, 20, 27, 7, 15, 26, 36],
    stars: [0, 4, 8],
  },
  "31": {
    moves: 22,
    deals: [2, 5, 9, 15, 21, 27, 37, 11],
    stars: [0, 6, 13],
  },
  "32": {
    moves: 16,
    deals: [8, 9, 14, 18, 21, 5, 16, 17],
    stars: [0, 4, 8],
  },
  "33": {
    moves: 18,
    deals: [9, 10, 15, 24, 29, 32, 6, 16],
    stars: [0, 4, 9],
  },
  "34": {
    moves: 17,
    deals: [6, 7, 18, 27, 32, 8, 13, 23],
    stars: [0, 4, 9],
  },
  "35": {
    moves: 22,
    deals: [1, 5, 9, 11, 12, 13, 20, 6],
    stars: [0, 5, 11],
  },
  "36": {
    moves: 33,
    deals: [3, 20, 33, 34, 4, 6, 25, 28],
    stars: [0, 5, 10],
  },
};

/** Returns the dice seed for a casual game on a deal, by the deal's seed and the game's 0-based index. */
function casualDiceSeed(seed: number, game: number): number {
  return seed * 1000 + game + 17;
}

describe("CLEARS_ASKED", () => {
  it("matches the pinned target clear rates for every set of levels", () => {
    expect(CLEARS_ASKED).toEqual(PINNED_ASKS);
    expect(Object.keys(CLEARS_ASKED)).toEqual(LEVEL_SETS.map(({ id }) => id));
  });
});

describe("askOf", () => {
  it("asks of each level what its place in its set asks", () => {
    expect(LEVELS.map(askOf)).toEqual(
      LEVEL_SETS.flatMap(({ id }) => CLEARS_ASKED[id]),
    );
  });

  it("throws for a level of a set that asks nothing of it", () => {
    const [first] = LEVELS;
    const entry: LevelEntry = {
      ...first!,
      set: { ...first!.set, id: "made-up" },
    };

    expect(() => askOf(entry)).toThrow(
      'Level 1\'s set, "made-up", asks nothing of it.',
    );
  });
});

describe("carefulFiguresOf", () => {
  it("counts each move's waves, the specials its bunches made, the shuffles and what each turn of the wind moved, leaving the wind's waves out of the move's", () => {
    const fixtures = [
      BASIC_MOVES.twoWaves,
      SPECIAL_MOVES.pufferMade,
      BASIC_MOVES.shuffle,
      ELEMENT_MOVES.windTurns,
    ];

    const figures = carefulFiguresOf({
      cleared: false,
      used: 4,
      records: fixtures.map(({ record }) => record),
    });

    expect(figures).toEqual({
      cleared: false,
      used: 4,
      waves: [2, 1, 1, 1],
      specials: 1,
      shuffles: 1,
      gusts: [2],
    });
  });

  it("counts the fuzzballs a turn of the wind moved in the fall it starts with, the waves the fall sets off left out", () => {
    const { record } = ELEMENT_MOVES.windTurns;
    const [fall] = record.gust.waves;
    const still: MoveRecord = {
      ...record,
      gust: {
        turns: 1,
        waves: [
          { ...fall, falls: [] },
          { ...fall, number: 1 },
        ],
      },
    };

    const { gusts } = carefulFiguresOf({
      cleared: false,
      used: 2,
      records: [record, still],
    });

    expect(gusts).toEqual([2, 0]);
  });
});

describe("REPORT_API", () => {
  it("plays the game's levels", () => {
    expect(REPORT_API.levels).toBe(LEVELS);
  });

  it("plays levels that keep their pinned moves, deals and stars", () => {
    const kept = Object.fromEntries(
      REPORT_API.levels.map(({ data: { id, moves, deals, stars } }) => [
        id,
        { moves, deals, stars },
      ]),
    );

    expect(kept).toEqual(PINNED_LEVEL_TARGETS);
  });

  it("asks of a level, by its number, what its place in its set asks", () => {
    expect(REPORT_API.asked(9)).toBe(80);
  });

  it("plays the casual player's 16 games on a deal, seeding each game deterministically", () => {
    const expected = Array.from({ length: 16 }, (_, game) =>
      REPORT_API.casual(OPEN_DEAL, casualDiceSeed(OPEN_DEAL.seed, game)),
    );

    expect(REPORT_API.casualGames(OPEN_DEAL)).toEqual(expected);
  });

  it("plays the casual player's first game on level 1 deal 1 as pinned", () => {
    expect(REPORT_API.casual(OPEN_DEAL, casualDiceSeed(1, 0))).toEqual({
      cleared: true,
      used: 6,
    });
  });

  it("plays the careful player's game on level 1 deal 1 as pinned", () => {
    expect(REPORT_API.careful(OPEN_DEAL)).toEqual({
      cleared: true,
      used: 3,
      waves: [3, 1, 3],
      specials: 1,
      shuffles: 0,
      gusts: [],
    });
  });

  it("deals a deal the moves and the seed it names", () => {
    expect([
      REPORT_API.casual(SHORT_DEAL, casualDiceSeed(2, 3)),
      REPORT_API.careful(SHORT_DEAL),
    ]).toEqual([
      { cleared: false, used: 5 },
      {
        cleared: false,
        used: 5,
        waves: [2, 2, 2, 1, 1],
        specials: 2,
        shuffles: 0,
        gusts: [],
      },
    ]);
  });

  it("proves level 1 deal 1 with its pinned clearing line", () => {
    expect(REPORT_API.proof({ level: 1, moves: 14, seed: 1 })).toEqual([
      { from: 34, to: 35 },
      { from: 15, to: 16 },
    ]);
  });
});
