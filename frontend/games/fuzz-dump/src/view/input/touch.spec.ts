import { TOUCH_FEEL, type TouchFeel } from "./touch";

/**
 * The touch numbers of C10, which change only at the owner's word:
 * a tap under 10 px and 250 ms, a column for each square dragged across, a
 * flick down of 2 squares within 160 ms, and a swipe up of 1.5 squares.
 */
const PINNED_TOUCH: Readonly<Record<keyof TouchFeel, number>> = {
  tapTravelCss: 10,
  tapMs: 250,
  columnSquares: 1,
  flickSquares: 2,
  flickMs: 160,
  pocketSquares: 1.5,
};

describe("TOUCH_FEEL", () => {
  it("holds the design's touch numbers", () => {
    expect(TOUCH_FEEL).toStrictEqual(PINNED_TOUCH);
  });
});
