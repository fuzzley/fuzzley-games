// Moves played by hand covering dust, bricks, cages, burrs, sleepyheads, and wind turns.

import {
  type MoveFixture,
  PLAYING,
  inBunch,
  besideBunch,
  byBlast,
} from "./shared";

/** Board-element move fixtures played by hand. */
export const ELEMENT_MOVES = {
  /** A bunch on dust, sweeping a layer off each square. */
  dustSwept: {
    picture: { pieces: ["bgb", "rbr", "avp"], dust: ["212", "000", "000"] },
    options: { goals: [PLAYING, { what: "dust" }], seed: 3 },
    record: {
      swap: { from: 1, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(0), what: "dusted", layersLeft: 1 },
            { ...inBunch(1), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(1), what: "dusted", layersLeft: 0 },
            { ...inBunch(2), what: "gathered", piece: 3, kind: "blue" },
            { ...inBunch(2), what: "dusted", layersLeft: 1 },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "red", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "amber", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30, 2],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A bunch beside a brick of one layer, breaking it. */
  brickBroken: {
    picture: { pieces: ["a1g", "bvb", "rbp"] },
    options: { goals: [PLAYING, { what: "brick" }], seed: 13 },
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
            { ...besideBunch(1), what: "broken", piece: 2 },
          ],
          falls: [
            { piece: 1, kind: "amber", from: 0, path: [3], lane: 0 },
            { piece: 10, kind: "violet", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "violet", from: null, path: [4], lane: 1 },
            { piece: 12, kind: "red", from: null, path: [1], lane: 1 },
            { piece: 3, kind: "green", from: 2, path: [5], lane: 2 },
            { piece: 13, kind: "amber", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30, 0],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A dasher going off down a caged fuzzball's column, opening its cage. */
  cageOpened: {
    picture: { pieces: ["bRa", "gvp", "rab"], marks: ["...", "|..", "..."] },
    options: { goals: [PLAYING, { what: "cage" }], seed: 26 },
    record: {
      swap: { from: 3, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "dasher-down",
              square: 4,
              piece: 4,
              kind: "green",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 4, step: 0 },
                { square: 1, step: 1 },
                { square: 7, step: 1 },
              ],
            },
          ],
          hits: [
            { ...byBlast(1, 1, 0), what: "uncaged", piece: 2 },
            { ...byBlast(7, 1, 0), what: "gathered", piece: 8, kind: "amber" },
          ],
          falls: [
            { piece: 2, kind: "red", from: 1, path: [7], lane: 1 },
            { piece: 10, kind: "blue", from: null, path: [4], lane: 1 },
            { piece: 11, kind: "blue", from: null, path: [1], lane: 1 },
          ],
          goalsLeft: [30, 0],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A bunch that takes in a caged fuzzball, gathering it. */
  cageBunched: {
    picture: { pieces: ["bBr", "rvb", "avp"] },
    options: { goals: [PLAYING, { what: "cage" }] },
    record: {
      swap: { from: 2, to: 5, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [0, 1, 2], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(0), what: "gathered", piece: 1, kind: "blue" },
            { ...inBunch(1), what: "gathered", piece: 2, kind: "blue" },
            { ...inBunch(2), what: "gathered", piece: 6, kind: "blue" },
          ],
          falls: [
            { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 11, kind: "amber", from: null, path: [1], lane: 1 },
            { piece: 12, kind: "violet", from: null, path: [2], lane: 2 },
          ],
          goalsLeft: [30, 0],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A bunch beside a burred fuzzball, brushing its burr off. */
  burrBrushedOff: {
    picture: { pieces: ["bgb", "rbr", "avp"], marks: ["...", "*..", "..."] },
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
            { ...besideBunch(3), what: "unburred", piece: 4 },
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
  /** A bunch under a sleepyhead, which falls to its bed and leaves. */
  sleepyheadBedded: {
    picture: { pieces: ["gzp", "abv", "vbg", "brb"] },
    options: { goals: [PLAYING, { what: "sleepyhead" }], seed: 3 },
    record: {
      swap: { from: 10, to: 9, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [4, 7, 10], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(4), what: "gathered", piece: 5, kind: "blue" },
            { ...inBunch(7), what: "gathered", piece: 8, kind: "blue" },
            { ...inBunch(10), what: "gathered", piece: 10, kind: "blue" },
            { what: "bedded", square: 10, piece: 2 },
          ],
          falls: [
            { piece: 2, kind: null, from: 1, path: [10], lane: 1 },
            { piece: 13, kind: "red", from: null, path: [7, 10], lane: 1 },
            { piece: 14, kind: "blue", from: null, path: [4, 7], lane: 1 },
            { piece: 15, kind: "violet", from: null, path: [1, 4], lane: 1 },
            { piece: 16, kind: "blue", from: null, path: [1], lane: 1 },
          ],
          goalsLeft: [30, 0],
        },
      ],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A dasher going off along a sleepyhead's row, which ruffles it. */
  sleepyheadRuffled: {
    picture: {
      pieces: ["brag", "gzpb", "rvbg", "agrb"],
      marks: ["....", "....", "-...", "...."],
    },
    options: { goals: [PLAYING], seed: 24 },
    record: {
      swap: { from: 8, to: 4, refused: false },
      waves: [
        {
          number: 1,
          bunches: [],
          blasts: [
            {
              what: "dasher-across",
              square: 4,
              piece: 9,
              kind: "red",
              setOffBy: null,
              wait: 0,
              strikes: [
                { square: 4, step: 0 },
                { square: 5, step: 1 },
                { square: 6, step: 2 },
                { square: 7, step: 3 },
              ],
            },
          ],
          hits: [
            { ...byBlast(5, 1, 0), what: "ruffled", piece: 6 },
            { ...byBlast(6, 2, 0), what: "gathered", piece: 7, kind: "pink" },
            { ...byBlast(7, 3, 0), what: "gathered", piece: 8, kind: "blue" },
          ],
          falls: [
            { piece: 1, kind: "blue", from: 0, path: [4], lane: 0 },
            { piece: 17, kind: "pink", from: null, path: [0], lane: 0 },
            { piece: 3, kind: "amber", from: 2, path: [6], lane: 2 },
            { piece: 18, kind: "green", from: null, path: [2], lane: 2 },
            { piece: 4, kind: "green", from: 3, path: [7], lane: 3 },
            { piece: 19, kind: "red", from: null, path: [3], lane: 3 },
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
  /** A move that brushes no burr off, after which a burr spreads. */
  burrSpreads: {
    picture: { pieces: ["bgb", "rbr", "avp"], marks: ["...", "...", "*.."] },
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
      burrSpread: { from: 6, to: 3, piece: 4 },
      gust: null,
      shuffle: null,
      outcome: "playing",
    },
  },
  /** A move after which the wind turns, and a fuzzball falls the new way into the square a brick holds open. */
  windTurns: {
    picture: { pieces: ["_2_", "brb", "abg"] },
    options: {
      wind: { every: 1, quarters: 1, wait: 1 },
      goals: [PLAYING],
      seed: 2,
    },
    record: {
      swap: { from: 4, to: 7, refused: false },
      waves: [
        {
          number: 1,
          bunches: [{ squares: [3, 4, 5], kind: "blue", makes: null }],
          blasts: [],
          hits: [
            { ...inBunch(3), what: "gathered", piece: 2, kind: "blue" },
            { ...inBunch(4), what: "gathered", piece: 6, kind: "blue" },
            { ...inBunch(5), what: "gathered", piece: 4, kind: "blue" },
            { ...besideBunch(1), what: "knocked", piece: 1, layersLeft: 1 },
          ],
          falls: [
            { piece: 8, kind: "amber", from: null, path: [3], lane: 0 },
            { piece: 9, kind: "amber", from: null, path: [5], lane: 2 },
          ],
          goalsLeft: [30],
        },
      ],
      burrSpread: null,
      gust: {
        turns: 1,
        waves: [
          {
            number: 0,
            bunches: [],
            blasts: [],
            hits: [],
            falls: [
              { piece: 8, kind: "amber", from: 3, path: [4], lane: 1 },
              { piece: 10, kind: "green", from: null, path: [3], lane: 1 },
            ],
            goalsLeft: [30],
          },
        ],
      },
      shuffle: null,
      outcome: "playing",
    },
  },
} as const satisfies Readonly<Record<string, MoveFixture>>;
