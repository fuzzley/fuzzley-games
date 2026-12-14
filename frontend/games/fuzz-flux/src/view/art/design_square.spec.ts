import { circle } from "@fz/phaser/shapes";
import { BODY, SQUARE, atLeastAPixel, inPixels } from "./design_square";

describe("inPixels", () => {
  it("draws the design's square a unit across, a body 58% of it", () => {
    const [body] = inPixels(
      [circle({ x: SQUARE / 2, y: 0 }, BODY, { color: 1 })],
      {
        unit: 50,
        pixelRatio: 2,
      },
    );

    expect(body).toEqual(circle({ x: 25, y: 0 }, 14.5, { color: 1 }));
  });
});

describe("atLeastAPixel", () => {
  it.each([
    [3, { unit: 100, pixelRatio: 2 }, 3],
    [1, { unit: 100, pixelRatio: 2 }, 2],
    [1, { unit: 80, pixelRatio: 1.5 }, 2.5],
  ])(
    "keeps %f of the design's units at %o, or widens it to a CSS pixel, %f",
    (units, scale, widened) => {
      expect(atLeastAPixel(units, scale)).toBe(widened);
    },
  );
});
