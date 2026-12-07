import { LAYOUT_SHAPES } from "./shapes.mjs";

describe("LAYOUT_SHAPES", () => {
  it("are the shapes the shelves were laid out for, each at twice the pixels", () => {
    expect(
      LAYOUT_SHAPES.map(
        ({ viewport: { width, height, deviceScaleFactor } }) =>
          `${String(width)} by ${String(height)} at ${String(deviceScaleFactor)}×`,
      ),
    ).toEqual([
      "1280 by 800 at 2×",
      "390 by 844 at 2×",
      "844 by 390 at 2×",
      "375 by 553 at 2×",
      "568 by 320 at 2×",
      "320 by 480 at 2×",
      "320 by 568 at 2×",
      "360 by 640 at 2×",
      "375 by 667 at 2×",
      "412 by 915 at 2×",
      "667 by 375 at 2×",
    ]);
  });
});
