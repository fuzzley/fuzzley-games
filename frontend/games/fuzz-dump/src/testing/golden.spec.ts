import { itemAt } from "@fz/core/records";
import { type Game, newGame } from "../rules/game/game";
import type { RestRecord, ShakeRecord } from "../rules/game/records";
import {
  type GoldenGame,
  digestOf,
  goldenFileOf,
  goldenGamesOf,
  goldenTextsOf,
  replayGolden,
  writtenOut,
} from "./golden";

/** A shake that tumbled 1 fuzzball and cleared the row it filled. */
const SHOOK: ShakeRecord = {
  falls: [
    { cells: [{ at: { x: 0, y: 13 }, cell: { kind: "blue", id: 1 } }], by: 1 },
  ],
  rows: [15],
  cleared: [{ at: { x: 0, y: 15 }, cell: { kind: "red", id: 2 } }],
  settle: [],
  score: 50,
  holesBefore: 1,
};

/** A square dropped 12 rows, setting off a wave of 2 rows that let 2 fuzzballs fall. */
const RESTED: RestRecord = {
  placed: [
    { at: { x: 3, y: 14 }, cell: { kind: "pink", id: 3 } },
    { at: { x: 4, y: 14 }, cell: { kind: "pink", id: 4 } },
  ],
  dropped: 12,
  waves: [
    {
      rows: [14, 15],
      cleared: [{ at: { x: 3, y: 14 }, cell: { kind: "pink", id: 3 } }],
      falls: [
        {
          cells: [
            { at: { x: 6, y: 12 }, cell: { kind: "green", id: 5 } },
            { at: { x: 6, y: 13 }, cell: { kind: "amber", id: 6 } },
          ],
          by: 2,
        },
      ],
      score: 300,
      static: 3,
    },
  ],
  levelBefore: 1,
  levelAfter: 2,
  over: false,
};

/** Returns the lines a game and a move's records are written out in. */
function linesOf(
  game: Game,
  shook: ShakeRecord | null,
  rested: RestRecord | null,
) {
  return writtenOut(game, shook, rested).split("\n");
}

describe("writtenOut()", () => {
  it("writes a game as dealt: its counts, its clump, the next and the crowd, the pocket, and its tray a row a line", () => {
    const lines = linesOf(newGame(2), null, null);

    expect(lines).toEqual([
      "score 0 rows 0 level 1 static 0",
      "clumps 0 shakes 0 holes 0 draws 2 over false",
      "clump stick-4 0 2 0",
      "next elbow crowd stick-3 square tee",
      "pocket - used false",
      ...Array.from({ length: 16 }, () => "........"),
    ]);
  });

  it("writes a shake's and a rest's records before the game, each fuzzball as its square and kind", () => {
    const lines = linesOf(newGame(2), SHOOK, RESTED);

    expect(lines.slice(0, 8)).toEqual([
      "shake falls 0,13,1>1",
      "shake rows 15",
      "shake cleared 0,15,2",
      "shake settle -",
      "shake score 50 holes 1",
      "rest placed 3,14,6 4,14,6 dropped 12",
      "wave 1 rows 14 15 cleared 3,14,6 falls 6,12,4;6,13,3>2 score 300 static 3",
      "rest levels 1 2 over false",
    ]);
  });

  it.each<[string, (game: Game) => void]>([
    ["the score", (game) => (game.score += 1)],
    ["the rows", (game) => (game.rows += 1)],
    ["the level", (game) => (game.level += 1)],
    ["the static", (game) => (game.static += 1)],
    ["the clumps", (game) => (game.clumps += 1)],
    ["the shakes", (game) => (game.shakes += 1)],
    ["the holes shaken", (game) => (game.holesShaken += 1)],
    ["the draws", (game) => (game.draws += 1)],
    ["whether it is over", (game) => (game.over = true)],
    [
      "the clump's turn",
      (game) => (game.clump = game.clump && { ...game.clump, turn: 1 }),
    ],
    [
      "the clump's row",
      (game) =>
        (game.clump = game.clump && { ...game.clump, at: { x: 2, y: 1 } }),
    ],
    [
      "the clump's column",
      (game) =>
        (game.clump = game.clump && { ...game.clump, at: { x: 3, y: 0 } }),
    ],
    [
      "the clump's shape",
      (game) => (game.clump = game.clump && { ...game.clump, shape: "tee" }),
    ],
    ["no clump", (game) => (game.clump = null)],
    ["the next", (game) => (game.next = "tee")],
    ["the crowd's order", (game) => game.crowd.reverse()],
    ["the pocket", (game) => (game.pocket = "tee")],
    ["the pocket used", (game) => (game.pocketUsed = true)],
    ["a fuzzball", (game) => (game.tray[127] = { kind: "red", id: 1 })],
  ])("writes %s", (_, change) => {
    const game = newGame(2);
    const before = writtenOut(game, null, null);

    change(game);

    expect(writtenOut(game, null, null)).not.toBe(before);
  });

  it("writes a fuzzball's kind", () => {
    const game = newGame(2);
    game.tray[127] = { kind: "red", id: 1 };
    const before = writtenOut(game, null, null);

    game.tray[127] = { kind: "blue", id: 1 };

    expect(writtenOut(game, null, null)).not.toBe(before);
  });

  it("writes no fuzzball's id, which the sketch's fuzzballs lack", () => {
    const game = newGame(2);
    game.tray[127] = { kind: "red", id: 1 };
    const before = writtenOut(game, SHOOK, RESTED);
    const renumbered: RestRecord = {
      ...RESTED,
      placed: RESTED.placed.map(({ at, cell }) => ({
        at,
        cell: { ...cell, id: cell.id + 10 },
      })),
    };

    game.tray[127] = { kind: "red", id: 9 };

    expect(writtenOut(game, SHOOK, renumbered)).toBe(before);
  });
});

describe("digestOf()", () => {
  it("hashes a text a character at a time, so texts that differ in a character differ", () => {
    expect([
      digestOf(""),
      digestOf("a") === digestOf("b"),
      digestOf("ab") === digestOf("ba"),
    ]).toEqual(["00000000", false, false]);
  });
});

describe("goldenFileOf()", () => {
  it("reads a golden game's seed, its moves and its digests", () => {
    const games = goldenFileOf({
      player: "new",
      games: [
        "4 | 1.-2 sp0.3 d p | 00000000 11111111 22222222 33333333 44444444",
      ],
    });

    expect(games).toEqual([
      {
        player: "new",
        place: 0,
        seed: 4,
        moves: [
          {
            shakes: false,
            pockets: false,
            drop: { from: "above", turn: 1, x: -2 },
          },
          {
            shakes: true,
            pockets: true,
            drop: { from: "above", turn: 0, x: 3 },
          },
          { shakes: false, pockets: false, drop: { from: "where it is" } },
          { shakes: false, pockets: true, drop: { from: "nowhere" } },
        ],
        digests: ["00000000", "11111111", "22222222", "33333333", "44444444"],
      },
    ]);
  });

  it.each<[string, unknown]>([
    ["no player", { games: [] }],
    ["no games", { player: "new" }],
    [
      "a digest short",
      { player: "new", games: ["4 | d d | 00000000 11111111"] },
    ],
    [
      "a move of no form",
      { player: "new", games: ["4 | 7.1 | 00000000 11111111"] },
    ],
    ["an empty move", { player: "new", games: ["4 |  | 00000000 11111111"] }],
  ])("refuses a file with %s", (_, file) => {
    expect(() => goldenFileOf(file)).toThrow(Error);
  });
});

describe("replayGolden()", () => {
  it("hands on each step once its digest matches, the game as dealt first with no records", () => {
    const golden = itemAt(goldenGamesOf("new"), 0);
    const steps: { shook: boolean; rested: boolean }[] = [];

    replayGolden(golden, ({ shook, rested }) => {
      steps.push({ shook: shook !== null, rested: rested !== null });
    });

    expect({
      count: steps.length,
      dealt: steps[0],
      rested: steps.slice(1).every(({ rested }) => rested),
    }).toEqual({
      count: golden.digests.length,
      dealt: { shook: false, rested: false },
      rested: true,
    });
  });

  it("names the move at which a digest differs from the pinned one", () => {
    const first = itemAt(goldenGamesOf("new"), 0);
    const golden: GoldenGame = {
      ...first,
      digests: first.digests.map((digest, move) =>
        move === 2 ? "00000000" : digest,
      ),
    };

    expect(() => {
      replayGolden(golden);
    }).toThrow(/after move 2\./);
  });
});

describe("goldenTextsOf()", () => {
  it("writes out each step of a golden game's moves as its pinned digests hash them", () => {
    const golden = itemAt(goldenGamesOf("new"), 0);

    const texts = goldenTextsOf(golden.seed, golden.moves);

    expect(texts.map(digestOf)).toEqual(golden.digests);
  });
});
