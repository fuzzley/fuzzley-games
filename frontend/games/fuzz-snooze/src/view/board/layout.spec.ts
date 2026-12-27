import { viewport } from "@fz/phaser/testing/pure";
import { layoutOf } from "./layout";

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
