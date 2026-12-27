import { type Draws, nextDraw } from "@fz/core/random";
import { drawIn } from "./draws";

/** Returns the draws of a field seeded with a seed, none drawn yet. */
function drawsOf(seed: number): Draws {
  return { seed, draws: 0 };
}

describe("drawIn", () => {
  it("draws a number from a span's least up to its most, as the draw's share of the way", () => {
    const span = { least: 2, most: 6 };

    const drawn = drawIn(drawsOf(1), span);

    expect(drawn).toBeCloseTo(2 + 4 * nextDraw(drawsOf(1)));
  });
});
