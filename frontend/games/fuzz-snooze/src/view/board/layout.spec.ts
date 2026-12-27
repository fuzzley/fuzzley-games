import { viewport } from "@fz/phaser/testing/pure";
import { acrossOf, cssLayoutOf, downOf, layoutOf } from "./layout";

describe("layoutOf", () => {
  it("fits the tallest sky the canvas holds, with its edge", () => {
    const { cell, width, height, frame } = layoutOf(viewport(400, 300, 1));

    // 300 less two edges of 2 leaves 296: 14 widths of 21.
    expect({ cell, width, height, frame }).toEqual({
      cell: 21,
      width: 189,
      height: 294,
      frame: 2,
    });
  });

  it("fits the widest sky a narrow canvas holds, with its edge", () => {
    const { cell } = layoutOf(viewport(100, 600, 1));

    // 100 less two edges of 2 leaves 96: 9 widths of 10.
    expect(cell).toBe(10);
  });

  it("keeps clear of the chrome", () => {
    const { y, frame } = layoutOf(
      viewport(400, 400, 1, { top: 100, right: 0, bottom: 0, left: 0 }),
    );

    expect(y - frame).toBeGreaterThanOrEqual(100);
  });
});

describe("cssLayoutOf", () => {
  it("says where the sky lies, and how large a width of it is, in CSS pixels", () => {
    // At 2 device pixels to a CSS pixel, 1200 less two edges of 4 leaves
    // 1192: 14 widths of 85, each 42.5 CSS pixels.
    const fit = layoutOf(viewport(800, 600, 2));

    expect(cssLayoutOf(fit)).toEqual({ sky: fit.css, oneWidth: 42.5 });
  });
});

describe("acrossOf and downOf", () => {
  it("put the sky's foot on the left at its bottom left, and its top on the right at its top right", () => {
    const fit = layoutOf(viewport(400, 300, 1));
    const { x, y, width, height } = fit;

    expect([acrossOf(fit, 0), downOf(fit, 0)]).toEqual([x, y + height]);
    expect([acrossOf(fit, 9), downOf(fit, 14)]).toEqual([x + width, y]);
  });
});
