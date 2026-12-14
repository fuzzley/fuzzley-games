import { SHAPE_IDS } from "../clumps/shapes";
import { newGame } from "../game/game";
import { waitingOf } from "./counts";

describe("waitingOf()", () => {
  it("counts each shape still to come, the next among them, and every other as none", () => {
    const game = newGame(1);
    game.next = "tee";
    game.crowd = ["elbow", "tee"];

    expect(waitingOf(game)).toEqual({
      "stick-3": 0,
      "stick-4": 0,
      elbow: 1,
      square: 0,
      tee: 2,
      "hook-right": 0,
      "hook-left": 0,
      "zigzag-right": 0,
      "zigzag-left": 0,
    });
  });

  it("lists the shapes in the crowd's order, whatever order they wait in", () => {
    const game = newGame(1);
    game.next = "zigzag-left";
    game.crowd = ["stick-3"];

    expect(Object.keys(waitingOf(game))).toEqual(SHAPE_IDS);
  });
});
