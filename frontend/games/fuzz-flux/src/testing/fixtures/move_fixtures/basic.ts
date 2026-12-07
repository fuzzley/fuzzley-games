// Moves played by hand covering core swaps, cascades, rolls, shuffles, and level endings.

import { type MoveFixture, PLAYING, inBunch, besideBunch } from "./shared";

/** Core move fixtures played by hand. */
export const BASIC_MOVES = {
  /** A swap that makes no bunch, refused. */
  refused: {
    picture: { pieces: ["bgb", "rbr", "avp"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 6, to: 7, refused: true },
      waves: [],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A bunch of 3 across, and the board falling in after it. */
  bunch: {
    picture: { pieces: ["bgb", "rbr", "avp"] },
    options: { goals: [PLAYING], seed: 3 },
    record: {
      swap: { from: 1, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(2), what: "gathered", piece: 3, kind: "blue" },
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
  /** A bunch whose fall lines up the next, a second wave. */
  twoWaves: {
    picture: { pieces: ["rag", "bvp", "bpv", "rbr"] },
    options: { goals: [PLAYING] },
    record: {
      swap: { from: 9, to: 10, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [3, 6, 9], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            { ...inBunch(6), what: "gathered", piece: 7, kind: "blue" },
            { ...inBunch(9), what: "gathered", piece: 11, kind: "blue" },
          ],
          falls: [
            { piece: 1, kind: "red", from: 0, path: [9], lane: 0 },
            { piece: 13, kind: "pink", from: null, path: [6], lane: 0 },
            { piece: 14, kind: "amber", from: null, path: [3], lane: 0 },
            { piece: 15, kind: "pink", from: null, path: [0], lane: 0 },
          ],
          goalsLeft: [30],
        },
        {
          number: 2,
          bunches: [{ squares: [9, 10, 11], kind: "red", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(9), what: "gathered", piece: 1, kind: "red" },
            { ...inBunch(10), what: "gathered", piece: 10, kind: "red" },
            { ...inBunch(11), what: "gathered", piece: 12, kind: "red" },
          ],
          falls: [
            { piece: 13, kind: "pink", from: 6, path: [9], lane: 0 },
            { piece: 14, kind: "amber", from: 3, path: [6], lane: 0 },
            { piece: 15, kind: "pink", from: 0, path: [3], lane: 0 },
            { piece: 16, kind: "green", from: null, path: [0], lane: 0 },
            { piece: 8, kind: "pink", from: 7, path: [10], lane: 1 },
            { piece: 5, kind: "violet", from: 4, path: [7], lane: 1 },
            { piece: 2, kind: "amber", from: 1, path: [4], lane: 1 },
            { piece: 17, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 9, kind: "violet", from: 8, path: [11], lane: 2 },
            { piece: 6, kind: "pink", from: 5, path: [8], lane: 2 },
            { piece: 3, kind: "green", from: 2, path: [5], lane: 2 },
            { piece: 18, kind: "violet", from: null, path: [2], lane: 2 },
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
  /** A bunch beside a brick, which it knocks, and a fuzzball let in that rolls in under it. */
  rollAndRefill: {
    picture: { pieces: ["a2g", "bvb", "rbp"] },
    options: { goals: [PLAYING], seed: 2 },
    record: {
      swap: { from: 4, to: 7, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [3, 4, 5], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(3), what: "gathered", piece: 4, kind: "blue" },
            { ...inBunch(4), what: "gathered", piece: 8, kind: "blue" },
            { ...inBunch(5), what: "gathered", piece: 6, kind: "blue" },
            { ...besideBunch(1), what: "knocked", piece: 2, layersLeft: 1 },
          ],
          falls: [
            { piece: 1, kind: "amber", from: 0, path: [3], lane: 0 },
            { piece: 10, kind: "amber", from: null, path: [0, 4], lane: 0 },
            { piece: 3, kind: "green", from: 2, path: [5], lane: 2 },
            { piece: 11, kind: "amber", from: null, path: [2], lane: 2 },
            { piece: 12, kind: "pink", from: null, path: [0], lane: 0 },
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
  /** A move that leaves no move, after which the board is shuffled into one with a move. */
  shuffle: {
    picture: { pieces: ["bgb", "rbr", "aga"] },
    options: {
      kinds: ["blue", "red", "amber", "green"],
      goals: [{ what: "gather", kind: "green", count: 30 }],
      seed: 15,
    },
    record: {
      swap: { from: 1, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(2), what: "gathered", piece: 3, kind: "blue" },
          ],
          falls: [
            { piece: 10, kind: "amber", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "red", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: {
        moves: [
          { piece: 10, from: 0, to: 1 },
          { piece: 11, from: 1, to: 0 },
          { piece: 12, from: 2, to: 8 },
          { piece: 4, from: 3, to: 5 },
          { piece: 2, from: 4, to: 2 },
          { piece: 6, from: 5, to: 6 },
          { piece: 7, from: 6, to: 3 },
          { piece: 8, from: 7, to: 4 },
          { piece: 9, from: 8, to: 7 },
        ],
      },
      outcome: "playing",
    },
  },
  /** A move that meets the level's last goal. */
  cleared: {
    picture: { pieces: ["bgb", "rbr", "avp"] },
    options: { goals: [{ what: "gather", kind: "blue", count: 3 }] },
    record: {
      swap: { from: 1, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(2), what: "gathered", piece: 3, kind: "blue" },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "violet", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [0],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "cleared",
    },
  },
  /** A level's last move, which meets no goal. */
  outOfMoves: {
    picture: { pieces: ["bgb", "rbr", "avp"] },
    options: {
      goals: [{ what: "gather", kind: "blue", count: 9 }],
      movesLeft: 1,
    },
    record: {
      swap: { from: 1, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(2), what: "gathered", piece: 3, kind: "blue" },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "violet", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [6],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "over",
    },
  },
} as const satisfies Readonly<Record<string, MoveFixture>>;
