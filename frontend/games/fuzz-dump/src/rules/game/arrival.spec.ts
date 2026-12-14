import { trayFrom } from "../../testing/board_picture";
import { squaresOf } from "../clumps/clump";
import { SHAPE_IDS } from "../clumps/shapes";
import { bringIn, entryOf } from "./arrival";
import { newGame } from "./game";

describe("entryOf()", () => {
  it("brings each shape in lying flat, its lowest fuzzballs on the last row of sky", () => {
    const lowest = SHAPE_IDS.map((shape) => {
      const clump = entryOf(shape);
      return [clump.turn, Math.max(...squaresOf(clump).map(({ y }) => y))];
    });

    expect(lowest).toEqual(SHAPE_IDS.map(() => [0, 1]));
  });

  it("brings each shape in in the middle, a square left of it where it can't be exactly", () => {
    const columns = SHAPE_IDS.map((shape) => [
      shape,
      [...new Set(squaresOf(entryOf(shape)).map(({ x }) => x))].sort(),
    ]);

    expect(Object.fromEntries(columns)).toEqual({
      "stick-3": [2, 3, 4],
      "stick-4": [2, 3, 4, 5],
      elbow: [3, 4],
      square: [3, 4],
      tee: [2, 3, 4],
      "hook-right": [2, 3, 4],
      "hook-left": [2, 3, 4],
      "zigzag-right": [2, 3, 4],
      "zigzag-left": [2, 3, 4],
    });
  });
});

describe("bringIn()", () => {
  it("brings the next shape in and has the crowd deal the one after", () => {
    const game = newGame(4);
    const { next } = game;

    bringIn(game);

    expect({ clump: game.clump, draws: game.draws }).toEqual({
      clump: entryOf(next),
      draws: 3,
    });
  });

  it("brings a shape out of the pocket in, drawing nothing", () => {
    const game = newGame(4);
    const { next } = game;

    bringIn(game, "square");

    expect({ clump: game.clump, next, draws: game.draws }).toEqual({
      clump: entryOf("square"),
      next: game.next,
      draws: 2,
    });
  });

  it("ends the game, with no clump in play, where the shape has no room to come in", () => {
    const game = newGame(4);
    game.tray.splice(
      0,
      game.tray.length,
      ...trayFrom(Array.from({ length: 15 }, () => "4.4.4.4.")),
    );

    bringIn(game, "square");

    expect({ clump: game.clump, over: game.over }).toEqual({
      clump: null,
      over: true,
    });
  });
});
