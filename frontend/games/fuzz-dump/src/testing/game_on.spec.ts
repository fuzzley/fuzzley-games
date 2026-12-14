import type { Clump } from "../rules/clumps/clump";
import { pictureOf } from "./board_picture";
import { gameOn } from "./game_on";

describe("gameOn()", () => {
  const clump: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 4 } };

  it("puts a new game on the drawn tray, with the clump given in play", () => {
    const game = gameOn(["1.......", "22.....3"], clump);

    expect({
      tray: pictureOf(game.tray, 3),
      clump: game.clump,
      seed: game.seed,
    }).toEqual({
      tray: ["........", "1.......", "22.....3"],
      clump,
      seed: 1,
    });
  });

  it("counts the ids the drawn fuzzballs took, so the next to rest takes the one after", () => {
    const game = gameOn(["1.......", "22.....3"], null);

    expect({ nextId: game.nextId, clump: game.clump }).toEqual({
      nextId: 5,
      clump: null,
    });
  });
});
