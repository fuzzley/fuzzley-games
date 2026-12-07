// Moves played by hand covering specials made, set off alone, chained, and paired.

import { type MoveFixture, PLAYING, inBunch, byBlast } from "./shared";

/** Special-piece move fixtures played by hand. */
export const SPECIAL_MOVES = {
  /** 4 down, made by a swap across, which leaves a dasher across. */
  dasherAcrossMade: {
    picture: { pieces: ["brg", "bav", "gbp", "brv"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 6, to: 7, refused: false },
      waves: [
        {
          number: 1,
          bunches: [
            {
              squares: [0, 3, 6, 9],
              kind: "blue",
              makes: { what: "dasher-across", square: 6, piece: 8 },
            },
          ],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            {
              what: "born",
              square: 6,
              piece: 8,
              made: "dasher-across",
              kind: "blue",
            },
            { ...inBunch(9), what: "gathered", piece: 10, kind: "blue" },
          ],
          falls: [
            { piece: 8, kind: "blue", from: 6, path: [9], lane: 0 },
            { piece: 13, kind: "pink", from: null, path: [6], lane: 0 },
            { piece: 14, kind: "amber", from: null, path: [3], lane: 0 },
            { piece: 15, kind: "pink", from: null, path: [0], lane: 0 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** 4 across, made by a swap down, which leaves a dasher down. */
  dasherDownMade: {
    picture: { pieces: ["bbgb", "rpba", "avgp"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 2, to: 6, refused: false },
      waves: [
        {
          number: 1,
          bunches: [
            {
              squares: [0, 1, 2, 3],
              kind: "blue",
              makes: { what: "dasher-down", square: 2, piece: 7 },
            },
          ],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 2, kind: "blue" },
            {
              what: "born",
              square: 2,
              piece: 7,
              made: "dasher-down",
              kind: "blue",
            },
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
          ],
          falls: [
            { piece: 13, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 14, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 15, kind: "violet", from: null, path: [3], lane: 3 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** 5 in an L, which leaves a puffer. */
  pufferMade: {
    picture: { pieces: ["bgr", "bav", "gbb", "bpa"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 6, to: 9, refused: false },
      waves: [
        {
          number: 1,
          bunches: [
            {
              squares: [0, 3, 6, 7, 8],
              kind: "blue",
              makes: { what: "puffer", square: 6, piece: 10 },
            },
          ],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            {
              what: "born",
              square: 6,
              piece: 10,
              made: "puffer",
              kind: "blue",
            },
            { ...inBunch(7), what: "gathered", piece: 8, kind: "blue" },
            { ...inBunch(8), what: "gathered", piece: 9, kind: "blue" },
          ],
          falls: [
            { piece: 13, kind: "pink", from: null, path: [3], lane: 0 },
            { piece: 14, kind: "amber", from: null, path: [0], lane: 0 },
            { piece: 5, kind: "amber", from: 4, path: [7], lane: 1 },
            { piece: 2, kind: "green", from: 1, path: [4], lane: 1 },
            { piece: 15, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 6, kind: "violet", from: 5, path: [8], lane: 2 },
            { piece: 3, kind: "red", from: 2, path: [5], lane: 2 },
            { piece: 16, kind: "violet", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A square of 4, which leaves a wisp. */
  wispMade: {
    picture: { pieces: ["bbr", "bga", "gbp"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 4, to: 7, refused: false },
      waves: [
        {
          number: 1,
          bunches: [
            {
              squares: [0, 1, 3, 4],
              kind: "blue",
              makes: { what: "wisp", square: 4, piece: 8 },
            },
          ],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 2, kind: "blue" },
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            { what: "born", square: 4, piece: 8, made: "wisp", kind: "blue" },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [3], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [0], lane: 0 },
            { piece: 12, kind: "amber", from: null, path: [1], lane: 1 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** 5 in a line, which leaves the frizzball. */
  frizzballMade: {
    picture: { pieces: ["bbgbb", "rpbav", "avrpg"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 2, to: 7, refused: false },
      waves: [
        {
          number: 1,
          bunches: [
            {
              squares: [0, 1, 2, 3, 4],
              kind: "blue",
              makes: { what: "frizzball", square: 2, piece: 8 },
            },
          ],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 2, kind: "blue" },
            {
              what: "born",
              square: 2,
              piece: 8,
              made: "frizzball",
              kind: "blue",
            },
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            { ...inBunch(4), what: "gathered", piece: 5, kind: "blue" },
          ],
          falls: [
            { piece: 16, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 17, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 18, kind: "violet", from: null, path: [3], lane: 3 },
            { piece: 19, kind: "green", from: null, path: [4], lane: 4 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A dasher across swapped, going off where it lands. */
  dasherGoesOff: {
    picture: { pieces: ["bra", "gvp", "rab"], marks: ["...", ".-.", "..."] },
    options: { goals: [PLAYING], seed: 3 },
    record: {
      swap: { from: 4, to: 1, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "dasher-across",
              square: 1,
              piece: 5,
              kind: "violet",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 1, step: 0 },
                { square: 0, step: 1 },
                { square: 2, step: 1 },
              ],
            },
          ],
          hits: [
            { ...byBlast(0, 1, 0), what: "gathered", piece: 1, kind: "blue" },
            { ...byBlast(2, 1, 0), what: "gathered", piece: 3, kind: "amber" },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "red", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "amber", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A puffer swapped, going off where it lands. */
  pufferGoesOff: {
    picture: {
      pieces: ["brag", "gvpb", "rabv", "pgra"],
      marks: ["....", ".o..", "....", "...."],
    },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 5, to: 1, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "puffer",
              square: 1,
              piece: 6,
              kind: "violet",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 1, step: 0 },
                { square: 0, step: 1 },
                { square: 2, step: 1 },
                { square: 5, step: 1 },
                { square: 3, step: 2 },
                { square: 4, step: 2 },
                { square: 6, step: 2 },
                { square: 9, step: 2 },
              ],
            },
          ],
          hits: [
            { ...byBlast(0, 1, 0), what: "gathered", piece: 1, kind: "blue" },
            { ...byBlast(2, 1, 0), what: "gathered", piece: 3, kind: "amber" },
            { ...byBlast(5, 1, 0), what: "gathered", piece: 2, kind: "red" },
            { ...byBlast(3, 2, 0), what: "gathered", piece: 4, kind: "green" },
            { ...byBlast(4, 2, 0), what: "gathered", piece: 5, kind: "green" },
            { ...byBlast(6, 2, 0), what: "gathered", piece: 7, kind: "pink" },
            { ...byBlast(9, 2, 0), what: "gathered", piece: 10, kind: "amber" },
          ],
          falls: [
            { piece: 17, kind: "pink", from: null, path: [4], lane: 0 },
            { piece: 18, kind: "amber", from: null, path: [0], lane: 0 },
            { piece: 19, kind: "amber", from: null, path: [9], lane: 1 },
            { piece: 20, kind: "pink", from: null, path: [5], lane: 1 },
            { piece: 21, kind: "red", from: null, path: [1], lane: 1 },
            { piece: 22, kind: "violet", from: null, path: [6], lane: 2 },
            { piece: 23, kind: "amber", from: null, path: [2], lane: 2 },
            { piece: 24, kind: "violet", from: null, path: [3], lane: 3 },
          ],
          goalsLeft: [29],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A wisp swapped, flying to a fuzzball its goal wants. */
  wispGoesOff: {
    picture: { pieces: ["bra", "gvp", "rab"], marks: ["...", ".w.", "..."] },
    options: { goals: [{ what: "gather", kind: "amber", count: 5 }], seed: 26 },
    record: {
      swap: { from: 4, to: 1, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "wisp",
              square: 1,
              piece: 5,
              kind: "violet",
              setOffBy: null,
              wait: 0,
              strikes: [{ square: 7, step: 1 }],
            },
          ],
          hits: [
            { ...byBlast(7, 1, 0), what: "gathered", piece: 8, kind: "amber" },
          ],
          falls: [
            { piece: 2, kind: "red", from: 4, path: [7], lane: 1 },
            { piece: 10, kind: "blue", from: null, path: [4], lane: 1 },
            { piece: 11, kind: "blue", from: null, path: [1], lane: 1 },
          ],
          goalsLeft: [4],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** The frizzball swapped with a fuzzball, gathering every one of its kind. */
  frizzballGoesOff: {
    picture: { pieces: ["bra", "gfp", "rab"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 4, to: 1, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "frizzball",
              square: 1,
              piece: 5,
              kind: "red",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 4, step: 1 },
                { square: 6, step: 2 },
              ],
            },
          ],
          hits: [
            { ...byBlast(4, 1, 0), what: "gathered", piece: 2, kind: "red" },
            { ...byBlast(6, 2, 0), what: "gathered", piece: 7, kind: "red" },
          ],
          falls: [
            { piece: 4, kind: "green", from: 3, path: [6], lane: 0 },
            { piece: 1, kind: "blue", from: 0, path: [3], lane: 0 },
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [4], lane: 1 },
            { piece: 12, kind: "pink", from: null, path: [1], lane: 1 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** Two dashers swapped together, going off as one. */
  twoDashers: {
    picture: { pieces: ["bra", "gvp", "rab"], marks: ["...", "-|.", "..."] },
    options: { goals: [PLAYING], seed: 3 },
    record: {
      swap: { from: 3, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "two-dashers",
              square: 4,
              piece: 4,
              kind: "green",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 4, step: 0 },
                { square: 1, step: 1 },
                { square: 3, step: 1 },
                { square: 5, step: 1 },
                { square: 7, step: 1 },
              ],
            },
          ],
          hits: [
            { ...byBlast(1, 1, 0), what: "gathered", piece: 2, kind: "red" },
            { ...byBlast(5, 1, 0), what: "gathered", piece: 6, kind: "pink" },
            { ...byBlast(7, 1, 0), what: "gathered", piece: 8, kind: "amber" },
          ],
          falls: [
            { piece: 1, kind: "blue", from: 0, path: [3], lane: 0 },
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "red", from: null, path: [7], lane: 1 },
            { piece: 12, kind: "blue", from: null, path: [4], lane: 1 },
            { piece: 13, kind: "violet", from: null, path: [1], lane: 1 },
            { piece: 3, kind: "amber", from: 2, path: [5], lane: 2 },
            { piece: 14, kind: "amber", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [29],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A dasher going off along a row with a puffer in it, which it sets off. */
  dasherSetsOffPuffer: {
    picture: {
      pieces: ["brag", "gvpb", "rabv"],
      marks: ["...o", ".-..", "...."],
    },
    options: { goals: [PLAYING], seed: 2 },
    record: {
      swap: { from: 5, to: 1, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "dasher-across",
              square: 1,
              piece: 6,
              kind: "violet",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 1, step: 0 },
                { square: 0, step: 1 },
                { square: 2, step: 1 },
                { square: 3, step: 2 },
              ],
            },
            {
              what: "puffer",
              square: 3,
              piece: 4,
              kind: "green",
              setOffBy: 0,
              wait: 2,
              strikes: [
                { square: 3, step: 0 },
                { square: 2, step: 1 },
                { square: 7, step: 1 },
                { square: 1, step: 2 },
                { square: 6, step: 2 },
                { square: 11, step: 2 },
              ],
            },
          ],
          hits: [
            { ...byBlast(0, 1, 0), what: "gathered", piece: 1, kind: "blue" },
            { ...byBlast(2, 1, 0), what: "gathered", piece: 3, kind: "amber" },
            { ...byBlast(3, 2, 0), what: "gathered", piece: 4, kind: "green" },
            { ...byBlast(7, 1, 1), what: "gathered", piece: 8, kind: "blue" },
            { ...byBlast(6, 2, 1), what: "gathered", piece: 7, kind: "pink" },
            {
              ...byBlast(11, 2, 1),
              what: "gathered",
              piece: 12,
              kind: "violet",
            },
          ],
          falls: [
            { piece: 13, kind: "amber", from: null, path: [0], lane: 0 },
            { piece: 14, kind: "pink", from: null, path: [1], lane: 1 },
            { piece: 15, kind: "amber", from: null, path: [6], lane: 2 },
            { piece: 16, kind: "amber", from: null, path: [2], lane: 2 },
            { piece: 17, kind: "blue", from: null, path: [11], lane: 3 },
            { piece: 18, kind: "green", from: null, path: [7], lane: 3 },
            { piece: 19, kind: "pink", from: null, path: [3], lane: 3 },
          ],
          goalsLeft: [29],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A wisp and a dasher swapped together, the wisp carrying the dasher to a square, where it goes off. */
  wispCarriesDasher: {
    picture: {
      pieces: ["brag", "gvpb", "rabv"],
      marks: ["....", "w-..", "...."],
    },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 4, to: 5, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "wisp-and-dasher-across",
              square: 5,
              piece: 5,
              kind: "green",
              setOffBy: null,
              wait: 0,
              strikes: [{ square: 6, step: 1 }],
            },
            {
              what: "dasher-across",
              square: 6,
              piece: null,
              kind: "green",
              setOffBy: 0,
              wait: 1,
              strikes: [
                { square: 6, step: 0 },
                { square: 5, step: 1 },
                { square: 7, step: 1 },
                { square: 4, step: 2 },
              ],
            },
          ],
          hits: [
            { ...byBlast(6, 0, 1), what: "gathered", piece: 7, kind: "pink" },
            { ...byBlast(7, 1, 1), what: "gathered", piece: 8, kind: "blue" },
          ],
          falls: [
            { piece: 1, kind: "blue", from: 0, path: [4], lane: 0 },
            { piece: 13, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 2, kind: "red", from: 1, path: [5], lane: 1 },
            { piece: 14, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 3, kind: "amber", from: 2, path: [6], lane: 2 },
            { piece: 15, kind: "violet", from: null, path: [2], lane: 2 },
            { piece: 4, kind: "green", from: 3, path: [7], lane: 3 },
            { piece: 16, kind: "violet", from: null, path: [3], lane: 3 },
          ],
          goalsLeft: [29],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
} as const satisfies Readonly<Record<string, MoveFixture>>;
