import { gameOn } from "../../testing/game_on";
import type { Clump } from "../clumps/clump";
import { fall, fallRoom, move, turn } from "./moves";

/** A stick of 3 standing in column 7, against the right wall. */
const AT_WALL: Clump = { shape: "stick-3", turn: 1, at: { x: 6, y: 5 } };

describe("move()", () => {
  it("moves the clump a column where it has room", () => {
    const game = gameOn([], AT_WALL);

    const moved = move(game, -1);

    expect({ moved, at: game.clump?.at }).toEqual({
      moved: true,
      at: { x: 5, y: 5 },
    });
  });

  it("refuses to move the clump into the wall, and leaves it be", () => {
    const game = gameOn([], AT_WALL);

    const moved = move(game, 1);

    expect({ moved, clump: game.clump }).toEqual({
      moved: false,
      clump: AT_WALL,
    });
  });

  it("refuses to move a clump into the pile", () => {
    const game = gameOn(
      Array.from({ length: 11 }, () => "......1."),
      AT_WALL,
    );

    expect(move(game, -1)).toBe(false);
  });

  it("moves nothing once the game is over", () => {
    const game = gameOn([], AT_WALL);
    game.over = true;

    expect({ moved: move(game, -1), clump: game.clump }).toEqual({
      moved: false,
      clump: AT_WALL,
    });
  });

  it("moves nothing with no clump in play", () => {
    expect(move(gameOn([], null), 1)).toBe(false);
  });
});

describe("turn()", () => {
  it("turns the clump a quarter where it has room as it is, taking no nudge", () => {
    const game = gameOn([], { shape: "tee", turn: 0, at: { x: 2, y: 5 } });

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({
      nudge: { x: 0, y: 0 },
      clump: { shape: "tee", turn: 1, at: { x: 2, y: 5 } },
    });
  });

  it("turns back a quarter the other way", () => {
    const game = gameOn([], { shape: "tee", turn: 0, at: { x: 2, y: 5 } });

    turn(game, -1);

    expect(game.clump?.turn).toBe(3);
  });

  it("squeezes a square from the wall where it has no room to turn there", () => {
    const game = gameOn([], AT_WALL);

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({
      nudge: { x: -1, y: 0 },
      clump: { shape: "stick-3", turn: 2, at: { x: 5, y: 5 } },
    });
  });

  it("lets a stick squeeze 2 up out of a well", () => {
    // Standing in column 3, rows 10 to 12, in a well 1 wide from row 10 down.
    const well = Array.from({ length: 6 }, () => "111.1111");
    const game = gameOn(well, {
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
    const game = gameOn(well, clump);

    const nudge = turn(game, 1);

    expect({ nudge, clump: game.clump }).toEqual({ nudge: null, clump });
  });

  it("turns nothing once the game is over", () => {
    const game = gameOn([], AT_WALL);
    game.over = true;

    expect({ nudge: turn(game, 1), clump: game.clump }).toEqual({
      nudge: null,
      clump: AT_WALL,
    });
  });

  it("turns nothing with no clump in play", () => {
    expect(turn(gameOn([], null), 1)).toBeNull();
  });
});

describe("fall() and fallRoom()", () => {
  const ON_PILE: Clump = { shape: "square", turn: 0, at: { x: 0, y: 13 } };

  it("let the clump fall a row where it has room", () => {
    const game = gameOn(["22......"], { ...ON_PILE, at: { x: 0, y: 11 } });

    const fell = fall(game);

    expect({ fell, at: game.clump?.at, room: fallRoom(game) }).toEqual({
      fell: true,
      at: { x: 0, y: 12 },
      room: 1,
    });
  });

  it("refuse to let a clump on the pile fall", () => {
    const game = gameOn(["22......"], ON_PILE);

    expect({
      fell: fall(game),
      room: fallRoom(game),
      clump: game.clump,
    }).toEqual({ fell: false, room: 0, clump: ON_PILE });
  });

  it("let nothing fall once the game is over", () => {
    const clump: Clump = { ...ON_PILE, at: { x: 0, y: 11 } };
    const game = gameOn(["22......"], clump);
    game.over = true;

    expect({ fell: fall(game), clump: game.clump }).toEqual({
      fell: false,
      clump,
    });
  });

  it("let nothing fall with no clump in play", () => {
    const game = gameOn([], null);

    expect({ fell: fall(game), room: fallRoom(game) }).toEqual({
      fell: false,
      room: 0,
    });
  });
});
