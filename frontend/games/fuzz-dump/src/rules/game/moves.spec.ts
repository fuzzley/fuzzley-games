import { trayFrom } from "../../testing/board_picture";
import type { Clump } from "../clumps/clump";
import { type Game, newGame } from "./game";
import { fall, fallRoom, move, turn } from "./moves";

/** Returns a new game on a tray drawn as rows of digits, with a clump in play. */
function gameWith(rows: readonly string[], clump: Clump | null): Game {
  const game = newGame(1);
  game.tray.splice(0, game.tray.length, ...trayFrom(rows));
  game.clump = clump;
  return game;
}

/** A stick of 3 standing in column 7, against the right wall. */
const AT_WALL: Clump = { shape: "stick-3", turn: 1, at: { x: 6, y: 5 } };

describe("move()", () => {
  it("moves the clump a column where it has room", () => {
    const game = gameWith([], AT_WALL);

    const moved = move(game, -1);

    expect({ moved, at: game.clump?.at }).toEqual({
      moved: true,
      at: { x: 5, y: 5 },
    });
  });

  it("refuses to move the clump into the wall, and leaves it be", () => {
    const game = gameWith([], AT_WALL);

    const moved = move(game, 1);

    expect({ moved, clump: game.clump }).toEqual({
      moved: false,
      clump: AT_WALL,
    });
  });

  it("refuses to move a clump into the pile", () => {
    const game = gameWith(
      Array.from({ length: 11 }, () => "......1."),
      AT_WALL,
    );

    expect(move(game, -1)).toBe(false);
  });

  it("moves nothing with no clump in play", () => {
    expect(move(gameWith([], null), 1)).toBe(false);
  });
});

describe("turn()", () => {
  it("turns the clump a quarter where it has room as it is, taking no nudge", () => {
    const game = gameWith([], { shape: "tee", turn: 0, at: { x: 2, y: 5 } });

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({
      nudge: { x: 0, y: 0 },
      clump: { shape: "tee", turn: 1, at: { x: 2, y: 5 } },
    });
  });

  it("turns back a quarter the other way", () => {
    const game = gameWith([], { shape: "tee", turn: 0, at: { x: 2, y: 5 } });

    turn(game, -1);

    expect(game.clump?.turn).toBe(3);
  });

  it("squeezes a square from the wall where it has no room to turn there", () => {
    const game = gameWith([], AT_WALL);

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({
      nudge: { x: -1, y: 0 },
      clump: { shape: "stick-3", turn: 2, at: { x: 5, y: 5 } },
    });
  });

  it("lets a stick squeeze 2 up out of a well", () => {
    // Standing in column 3, rows 10 to 12, in a well 1 wide from row 10 down.
    const well = Array.from({ length: 6 }, () => "111.1111");
    const game = gameWith(well, {
      shape: "stick-3",
      turn: 1,
      at: { x: 2, y: 10 },
    });

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({
      nudge: { x: 0, y: -2 },
      clump: { shape: "stick-3", turn: 2, at: { x: 2, y: 8 } },
    });
  });

  it("refuses to turn where no nudge has room, and leaves the clump be", () => {
    const well = Array.from({ length: 8 }, () => "111.1111");
    const clump: Clump = { shape: "stick-3", turn: 1, at: { x: 2, y: 10 } };
    const game = gameWith(well, clump);

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({ nudge: null, clump });
  });

  it("turns nothing with no clump in play", () => {
    expect(turn(gameWith([], null), 1)).toBeNull();
  });
});

describe("fall() and fallRoom()", () => {
  const ON_PILE: Clump = { shape: "square", turn: 0, at: { x: 0, y: 13 } };

  it("let the clump fall a row where it has room", () => {
    const game = gameWith(["22......"], { ...ON_PILE, at: { x: 0, y: 11 } });

    const fell = fall(game);

    expect({ fell, at: game.clump?.at, room: fallRoom(game) }).toEqual({
      fell: true,
      at: { x: 0, y: 12 },
      room: 1,
    });
  });

  it("refuse to let a clump on the pile fall", () => {
    const game = gameWith(["22......"], ON_PILE);

    expect({
      fell: fall(game),
      room: fallRoom(game),
      clump: game.clump,
    }).toEqual({ fell: false, room: 0, clump: ON_PILE });
  });

  it("let nothing fall with no clump in play", () => {
    const game = gameWith([], null);

    expect({ fell: fall(game), room: fallRoom(game) }).toEqual({
      fell: false,
      room: 0,
    });
  });
});
