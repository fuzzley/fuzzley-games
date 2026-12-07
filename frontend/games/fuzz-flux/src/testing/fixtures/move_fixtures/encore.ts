// The encore played by hand: spare moves turning fuzzballs special and setting them off.

import { type EncoreFixture, byBlast } from "./shared";

/** The encore of two spare moves, each a fuzzball made special and set off. */
export const ENCORE_FIXTURE: EncoreFixture = {
  picture: { pieces: ["bgb", "rbr", "avp"] },
  options: {
    goals: [{ what: "gather", kind: "blue", count: 3 }],
    goalsLeft: [0],
    movesLeft: 2,
  },
  record: {
    spares: [
      {
        waves: [
          {
            number: 1,
            bunches: [],
            blasts: [
              {
                what: "dasher-across",
                square: 4,
                piece: 5,
                kind: "blue",
                setOffBy: null,
                wait: 0,
                strikes: [
                  { square: 4, step: 0 },
                  { square: 3, step: 1 },
                  { square: 5, step: 1 },
                ],
              },
            ],
            hits: [
              { ...byBlast(3, 1, 0), what: "gathered", piece: 4, kind: "red" },
              { ...byBlast(5, 1, 0), what: "gathered", piece: 6, kind: "red" },
            ],
            falls: [
              { piece: 1, kind: "blue", from: 0, path: [3], lane: 0 },
              { piece: 10, kind: "pink", from: null, path: [0], lane: 0 },
              { piece: 2, kind: "green", from: 1, path: [4], lane: 1 },
              { piece: 11, kind: "amber", from: null, path: [1], lane: 1 },
              { piece: 3, kind: "blue", from: 2, path: [5], lane: 2 },
              { piece: 12, kind: "violet", from: null, path: [2], lane: 2 },
            ],
            goalsLeft: [0],
          },
        ],
      },
      {
        waves: [
          {
            number: 1,
            bunches: [],
            blasts: [
              {
                what: "dasher-down",
                square: 1,
                piece: 11,
                kind: "amber",
                setOffBy: null,
                wait: 0,
                strikes: [
                  { square: 1, step: 0 },
                  { square: 4, step: 1 },
                  { square: 7, step: 2 },
                ],
              },
            ],
            hits: [
              {
                ...byBlast(4, 1, 0),
                what: "gathered",
                piece: 2,
                kind: "green",
              },
              {
                ...byBlast(7, 2, 0),
                what: "gathered",
                piece: 8,
                kind: "violet",
              },
            ],
            falls: [
              { piece: 13, kind: "pink", from: null, path: [7], lane: 1 },
              { piece: 14, kind: "red", from: null, path: [4], lane: 1 },
              { piece: 15, kind: "green", from: null, path: [1], lane: 1 },
            ],
            goalsLeft: [0],
          },
        ],
      },
    ],
  },
};
