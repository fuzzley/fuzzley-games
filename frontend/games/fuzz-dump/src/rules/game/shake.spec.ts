import { gameOn } from "../../testing/game_on";
import { pictureOf } from "../../testing/board_picture";
import { entryOf } from "./arrival";
import { shake } from "./shake";

/** A board whose bottom row a shake fills, with a fuzzball over a hole besides. */
const FILLS_A_ROW = ["1.......", "....2222", "1111...."];

/** A board with an overhang 2 deep over the gap in column 1 where a stick of 3 stands. */
const OVERHANG = [
  ".11.....",
  ".11.....",
  "..1.....",
  "..1.....",
  "..1.....",
  ".11.....",
];

/** A board with an overhang 1 deep over the gap in column 1 where a stick of 3 stands. */
const SHALLOW_OVERHANG = [
  ".11.....",
  "..1.....",
  "..1.....",
  "..1.....",
  ".11.....",
];

/** Returns a game on a board, its first clump in play and its meter full. */
function fullMeterOn(rows: readonly string[]) {
  const game = gameOn(rows, entryOf("tee"));
  game.static = 12;
  return game;
}

describe("shake()", () => {
  it("tumbles every fuzzball straight down, clears the rows that fill and moves the rows above down whole", () => {
    const game = fullMeterOn(FILLS_A_ROW);

    const record = shake(game);

    expect({ record, tray: pictureOf(game.tray, 3) }).toEqual({
      record: {
        falls: [
          [0, 13, 1, "blue"],
          [4, 14, 2, "red"],
          [5, 14, 3, "red"],
          [6, 14, 4, "red"],
          [7, 14, 5, "red"],
        ].map(([x, y, id, kind]) => ({
          cells: [{ at: { x, y }, cell: { kind, id } }],
          by: 1,
        })),
        rows: [15],
        cleared: [
          { at: { x: 0, y: 15 }, cell: { kind: "blue", id: 6 } },
          { at: { x: 1, y: 15 }, cell: { kind: "blue", id: 7 } },
          { at: { x: 2, y: 15 }, cell: { kind: "blue", id: 8 } },
          { at: { x: 3, y: 15 }, cell: { kind: "blue", id: 9 } },
          { at: { x: 4, y: 15 }, cell: { kind: "red", id: 2 } },
          { at: { x: 5, y: 15 }, cell: { kind: "red", id: 3 } },
          { at: { x: 6, y: 15 }, cell: { kind: "red", id: 4 } },
          { at: { x: 7, y: 15 }, cell: { kind: "red", id: 5 } },
        ],
        settle: [
          {
            cells: [{ at: { x: 0, y: 14 }, cell: { kind: "blue", id: 1 } }],
            by: 1,
          },
        ],
        score: 50,
        holesBefore: 5,
      },
      tray: ["........", "........", "1......."],
    });
  });

  it("spends the meter, counts the shake and the holes it closed, and scores its rows", () => {
    const game = fullMeterOn(FILLS_A_ROW);
    game.holesShaken = 2;

    shake(game);

    expect({
      static: game.static,
      shakes: game.shakes,
      holesShaken: game.holesShaken,
      score: game.score,
      rows: game.rows,
    }).toEqual({ static: 0, shakes: 1, holesShaken: 7, score: 50, rows: 1 });
  });

  it("multiplies its points by the level, and goes up a level as the rows reach it", () => {
    const game = fullMeterOn(FILLS_A_ROW);
    game.level = 3;
    game.rows = 29;

    const record = shake(game);

    expect({ score: record?.score, level: game.level }).toEqual({
      score: 150,
      level: 4,
    });
  });

  it("leaves the clump in play where the pile doesn't cover it", () => {
    const game = fullMeterOn(FILLS_A_ROW);

    shake(game);

    expect(game.clump).toEqual(entryOf("tee"));
  });

  it("lifts the clump in play clear a row at a time where the pile tumbles onto it", () => {
    const game = fullMeterOn(OVERHANG);
    game.clump = { shape: "stick-3", turn: 1, at: { x: 0, y: 12 } };

    shake(game);

    expect({ clump: game.clump, tray: pictureOf(game.tray, 6) }).toEqual({
      clump: { shape: "stick-3", turn: 1, at: { x: 0, y: 10 } },
      tray: [
        "..1.....",
        "..1.....",
        "..1.....",
        ".11.....",
        ".11.....",
        ".11.....",
      ],
    });
  });

  it("lifts the clump in play only as far as it takes to clear the pile that tumbled onto it", () => {
    const game = fullMeterOn(SHALLOW_OVERHANG);
    game.clump = { shape: "stick-3", turn: 1, at: { x: 0, y: 12 } };

    shake(game);

    expect(game.clump).toEqual({
      shape: "stick-3",
      turn: 1,
      at: { x: 0, y: 11 },
    });
  });

  it.each([
    ["before the meter is full", 11, false],
    ["once the game is over", 12, true],
  ])("refuses %s, and leaves the game be", (_, meter, over) => {
    const game = fullMeterOn(FILLS_A_ROW);
    game.static = meter;
    game.over = over;
    const before = structuredClone(game);

    const record = shake(game);

    expect({ record, game }).toEqual({ record: null, game: before });
  });
});
