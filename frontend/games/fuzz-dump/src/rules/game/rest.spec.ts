import { gameOn } from "../../testing/game_on";
import { pictureOf } from "../../testing/board_picture";
import type { Clump } from "../clumps/clump";
import { waitingOf } from "../crowd/counts";
import { entryOf } from "./arrival";
import { drop, rest } from "./rest";

/** A square resting on the floor in columns 4 and 5. */
const ON_FLOOR: Clump = { shape: "square", turn: 0, at: { x: 3, y: 14 } };

/** A square at the top of columns 4 and 5, with the whole tray to fall. */
const AT_TOP: Clump = { shape: "square", turn: 0, at: { x: 3, y: 0 } };

/** A square filling the last 2 squares of the floor's row. */
const FILLING: Clump = { shape: "square", turn: 0, at: { x: 6, y: 14 } };

/** A board whose row 13 a stick of 3 lying in it fills, setting off a chain of 2. */
const CHAIN = ["4..66...", "4..66...", "44444...", "444..333", "4222443."];

describe("rest()", () => {
  it("puts the clump's fuzzballs on the tray, each taking the next id, and brings the next clump in", () => {
    const game = gameOn(["11......"], ON_FLOOR);
    const { next } = game;

    const record = rest(game);

    expect({
      record,
      tray: pictureOf(game.tray, 2),
      clump: game.clump,
      clumps: game.clumps,
      nextId: game.nextId,
    }).toEqual({
      record: {
        placed: [
          { at: { x: 3, y: 14 }, cell: { kind: "pink", id: 3 } },
          { at: { x: 4, y: 14 }, cell: { kind: "pink", id: 4 } },
          { at: { x: 3, y: 15 }, cell: { kind: "pink", id: 5 } },
          { at: { x: 4, y: 15 }, cell: { kind: "pink", id: 6 } },
        ],
        dropped: 0,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: false,
      },
      tray: ["...66...", "11.66..."],
      clump: entryOf(next),
      clumps: 1,
      nextId: 7,
    });
  });

  it("clears the row the clump filled and lets what it cut loose fall, scoring 100 and 1 static", () => {
    const game = gameOn(["111111.."], FILLING);

    const record = rest(game);

    expect({
      waves: record?.waves,
      tray: pictureOf(game.tray, 2),
      counts: { score: game.score, rows: game.rows, static: game.static },
    }).toEqual({
      waves: [
        {
          rows: [15],
          cleared: [
            { at: { x: 0, y: 15 }, cell: { kind: "blue", id: 1 } },
            { at: { x: 1, y: 15 }, cell: { kind: "blue", id: 2 } },
            { at: { x: 2, y: 15 }, cell: { kind: "blue", id: 3 } },
            { at: { x: 3, y: 15 }, cell: { kind: "blue", id: 4 } },
            { at: { x: 4, y: 15 }, cell: { kind: "blue", id: 5 } },
            { at: { x: 5, y: 15 }, cell: { kind: "blue", id: 6 } },
            { at: { x: 6, y: 15 }, cell: { kind: "pink", id: 9 } },
            { at: { x: 7, y: 15 }, cell: { kind: "pink", id: 10 } },
          ],
          falls: [
            {
              cells: [
                { at: { x: 6, y: 14 }, cell: { kind: "pink", id: 7 } },
                { at: { x: 7, y: 14 }, cell: { kind: "pink", id: 8 } },
              ],
              by: 1,
            },
          ],
          score: 100,
          static: 1,
        },
      ],
      tray: ["........", "......66"],
      counts: { score: 100, rows: 1, static: 1 },
    });
  });

  it("scores a chain's second wave twice over, with 2 more static", () => {
    const game = gameOn(CHAIN, {
      shape: "stick-3",
      turn: 0,
      at: { x: 5, y: 12 },
    });

    const record = rest(game);

    expect({
      waves: record?.waves.map(({ rows, score, static: gained }) => ({
        rows,
        score,
        static: gained,
      })),
      tray: pictureOf(game.tray, 5),
      counts: { score: game.score, rows: game.rows, static: game.static },
    }).toEqual({
      waves: [
        { rows: [13], score: 100, static: 1 },
        { rows: [14], score: 200, static: 3 },
      ],
      tray: ["........", "........", "4.......", "4..66...", "4222443."],
      counts: { score: 300, rows: 2, static: 4 },
    });
  });

  it("scores 4 rows 1,000 and fills the meter no further than 12", () => {
    const well = Array.from({ length: 4 }, () => "1111111.");
    const game = gameOn(well, {
      shape: "stick-4",
      turn: 1,
      at: { x: 5, y: 12 },
    });
    game.static = 11;

    const record = rest(game);

    expect({
      rows: record?.waves.map(({ rows }) => rows),
      counts: { score: game.score, rows: game.rows, static: game.static },
    }).toEqual({
      rows: [[12, 13, 14, 15]],
      counts: { score: 1000, rows: 4, static: 12 },
    });
  });

  it("scores rows at the level they cleared at, then goes up a level every 10 rows, the new shapes joining the crowd", () => {
    const game = gameOn(["111111.."], FILLING);
    game.rows = 9;

    const record = rest(game);
    const waiting = waitingOf(game);

    expect({
      levels: [record?.levelBefore, record?.levelAfter, game.level],
      score: game.score,
      joined: [waiting["hook-right"], waiting["hook-left"]],
    }).toEqual({ levels: [1, 2, 2], score: 100, joined: [1, 1] });
  });

  it("multiplies a wave's points by the level", () => {
    const game = gameOn(["111111.."], FILLING);
    game.rows = 20;
    game.level = 3;

    rest(game);

    expect(game.score).toBe(300);
  });

  it("records the level a rest began and ended at", () => {
    const game = gameOn(["111111.."], FILLING);
    game.rows = 20;
    game.level = 3;

    const record = rest(game);

    expect([record?.levelBefore, record?.levelAfter]).toEqual([3, 3]);
  });

  it("lets the pocket be used again", () => {
    const game = gameOn([], ON_FLOOR);
    game.pocketUsed = true;

    rest(game);

    expect(game.pocketUsed).toBe(false);
  });

  it("ends the game where the next clump has no room to come in, with no clump in play", () => {
    const pile = Array.from({ length: 14 }, () => "...11...");
    const game = gameOn(pile, { shape: "square", turn: 0, at: { x: 3, y: 0 } });

    const record = rest(game);

    expect({
      placed: record?.placed.length,
      over: [record?.over, game.over],
      clump: game.clump,
    }).toEqual({ placed: 4, over: [true, true], clump: null });
  });

  it("ends the game where the clump would rest reaching above the sky, keeping it in play and the tray as it was", () => {
    const pile = Array.from({ length: 15 }, () => "...11...");
    const clump: Clump = { shape: "square", turn: 0, at: { x: 3, y: -1 } };
    const game = gameOn(pile, clump);

    const record = rest(game, 3);

    expect({
      record,
      clump: game.clump,
      over: game.over,
      clumps: game.clumps,
      tray: pictureOf(game.tray, 16),
    }).toEqual({
      record: {
        placed: [],
        dropped: 3,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: true,
      },
      clump,
      over: true,
      clumps: 0,
      tray: [".".repeat(8), ...pile],
    });
  });

  it("does nothing with no clump in play", () => {
    expect(rest(gameOn([], null))).toBeNull();
  });

  it("rests nothing once the game is over, so the clump it kept fills nothing", () => {
    const game = gameOn([], ON_FLOOR);
    game.over = true;

    expect({ record: rest(game), tray: pictureOf(game.tray, 2) }).toEqual({
      record: null,
      tray: ["........", "........"],
    });
  });
});

describe("drop()", () => {
  it("drops the clump as far as it can fall and brings it to rest there, scoring a point a row", () => {
    const game = gameOn([], AT_TOP);

    const record = drop(game);

    expect({
      dropped: record?.dropped,
      rows: record?.placed.map(({ at }) => at.y),
      score: game.score,
    }).toEqual({ dropped: 14, rows: [14, 14, 15, 15], score: 14 });
  });

  it("does nothing with no clump in play", () => {
    expect(drop(gameOn([], null))).toBeNull();
  });

  it("drops nothing once the game is over, leaving the clump where it was", () => {
    const game = gameOn([], AT_TOP);
    game.over = true;

    expect({ record: drop(game), clump: game.clump }).toEqual({
      record: null,
      clump: AT_TOP,
    });
  });
});
