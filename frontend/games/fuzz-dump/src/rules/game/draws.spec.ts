import { createRandom } from "@fz/core/random";
import { drawOf } from "./draws";
import { newGame } from "./game";

describe("drawOf()", () => {
  it("draws the seed's numbers in turn, as createRandom() gives them, counting each", () => {
    const game = { ...newGame(9), draws: 0 };
    const random = createRandom(9);

    const drawn = [drawOf(game), drawOf(game), drawOf(game)];

    expect({ drawn, draws: game.draws }).toEqual({
      drawn: [random(), random(), random()],
      draws: 3,
    });
  });

  it("draws on from the count in a game taken up from a save", () => {
    const game = newGame(9);
    const taken = { ...game };

    expect(drawOf(taken)).toBe(drawOf(game));
  });
});
