import { viewport } from "@fz/phaser/testing/pure";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import { layoutOf } from "./layout";

describe("layoutOf()", () => {
  it("makes the square and the wall whole device pixels at an odd pixel ratio", () => {
    const layout = layoutOf(viewport(517, 517, 2.625));

    expect(
      [layout.square, layout.board.x, layout.board.y, layout.wall].every((n) =>
        Number.isInteger(n),
      ),
    ).toBe(true);
  });

  it("keeps clear of the chrome", () => {
    const layout = layoutOf(
      viewport(400, 400, 1, { top: 100, right: 0, bottom: 0, left: 0 }),
    );

    expect(layout.board.y).toBeGreaterThanOrEqual(100);
  });

  it("gives the shell the board in CSS pixels", () => {
    const layout = layoutOf(viewport(400, 300, 2));

    expect(layout.css).toEqual({
      x: layout.board.x / 2,
      y: layout.board.y / 2,
      width: layout.board.width / 2,
      height: layout.board.height / 2,
    });
  });

  it("lays out 8 squares across and 16 down, the sky's and the tray's", () => {
    const { sky, tray, square } = layoutOf(viewport(400, 300, 1));

    expect({
      across: [sky.width, tray.width],
      down: [sky.height, tray.height],
    }).toEqual({
      across: [COLUMNS * square, COLUMNS * square],
      down: [SKY_ROWS * square, (ROWS - SKY_ROWS) * square],
    });
  });

  it("lays the tray under the sky", () => {
    const { sky, tray } = layoutOf(viewport(400, 300, 1));

    expect({ x: tray.x, y: tray.y }).toEqual({
      x: sky.x,
      y: sky.y + sky.height,
    });
  });

  it("gives each column a lane a square wide, from the rim to the floor", () => {
    const { lanes, tray, square } = layoutOf(viewport(400, 300, 1));

    expect(lanes).toEqual(
      Array.from({ length: COLUMNS }, (_, column) => ({
        ...tray,
        x: tray.x + column * square,
        width: square,
      })),
    );
  });
});
