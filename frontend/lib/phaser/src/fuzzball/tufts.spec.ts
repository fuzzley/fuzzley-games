import { extentOf } from "../shapes";
import { billionths } from "../testing/pure";
import { tuftOf } from "./tufts";

describe("tuftOf", () => {
  it("draws a tuft about its middle in the ink it is handed alone, a strand 18 of the square's units long and 9.5 wide, its middle bowed 3.6 above its ends", () => {
    const tuft = tuftOf(0x123456);
    const areas = tuft.map(extentOf);

    expect({
      colors: new Set(tuft.map(({ color }) => color)),
      left: billionths(Math.min(...areas.map(({ x }) => x))),
      right: billionths(Math.max(...areas.map(({ x, width }) => x + width))),
      top: billionths(Math.min(...areas.map(({ y }) => y))),
      bottom: billionths(Math.max(...areas.map(({ y, height }) => y + height))),
    }).toEqual({
      colors: new Set([0x123456]),
      left: -(9 + 4.75),
      right: 9 + 4.75,
      top: -(3.6 + 4.75),
      bottom: 4.75,
    });
  });
});
