import { billionths, colorsIn, reachOf } from "../testing/pure";
import { tuftOf } from "./tufts";

describe("tuftOf", () => {
  it("draws a tuft about its middle in the ink it is handed alone, a strand 18 of the square's units long and 9.5 wide, its middle bowed 3.6 above its ends", () => {
    const tuft = tuftOf(0x123456);
    const { left, right, up, down } = reachOf(tuft);

    expect({
      colors: colorsIn(tuft),
      left: billionths(left),
      right: billionths(right),
      up: billionths(up),
      down: billionths(down),
    }).toEqual({
      colors: new Set([0x123456]),
      left: 9 + 4.75,
      right: 9 + 4.75,
      up: 3.6 + 4.75,
      down: 4.75,
    });
  });
});
