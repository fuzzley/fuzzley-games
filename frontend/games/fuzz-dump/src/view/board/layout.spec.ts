import { framePixels, roomInside } from "@fz/phaser/layout";
import { viewport } from "@fz/phaser/testing/pure";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import { trayLookOf } from "../art/tray";
import { WALL_CSS_PX, layoutOf } from "./layout";

/** The shapes the board is laid out at in the specs, as CSS width, height and pixel ratio: a phone upright and on its side, a small one, a wide window, and odd ratios. */
const SHAPES = [
  [390, 844, 3],
  [844, 390, 3],
  [320, 480, 2],
  [568, 320, 2],
  [1280, 800, 1],
  [517, 517, 2.625],
  [1000, 701, 1.25],
] as const;

describe("layoutOf()", () => {
  it.each(SHAPES)(
    "makes every part whole device pixels (%i × %i at %f)",
    (width, height, ratio) => {
      const { board, squares, sky, tray, rails, floor, lanes, square, wall } =
        layoutOf(viewport(width, height, ratio));

      const rects = [board, squares, sky, tray, rails.left, rails.right];
      const numbers = [
        square,
        wall,
        ...[...rects, floor, ...lanes].flatMap(
          ({ x, y, width: across, height: down }) => [x, y, across, down],
        ),
      ];
      expect(numbers.every((n) => Number.isInteger(n))).toBe(true);
    },
  );

  it("keeps clear of the chrome", () => {
    const layout = layoutOf(
      viewport(400, 400, 1, { top: 100, right: 0, bottom: 0, left: 0 }),
    );

    expect(layout.board.y).toBeGreaterThanOrEqual(100);
  });

  it.each(SHAPES)(
    "fits the whole board with its wall inside the room (%i × %i at %f)",
    (width, height, ratio) => {
      const shape = viewport(width, height, ratio, {
        top: 60,
        right: 12,
        bottom: 24,
        left: 12,
      });
      const room = roomInside(shape);

      const { board, wall } = layoutOf(shape);

      expect({
        left: board.x - wall >= room.x,
        top: board.y - wall >= room.y,
        right: board.x + board.width + wall <= room.x + room.width,
        bottom: board.y + board.height + wall <= room.y + room.height,
      }).toEqual({ left: true, top: true, right: true, bottom: true });
    },
  );

  it.each(SHAPES)(
    "lays out the largest square that leaves room for the rails and the floor (%i × %i at %f)",
    (width, height, ratio) => {
      const shape = viewport(width, height, ratio);
      const room = roomInside(shape);
      const wall = framePixels(WALL_CSS_PX, ratio);

      const { square } = layoutOf(shape);

      const larger = trayLookOf({ unit: square + 1, pixelRatio: ratio });
      expect(
        COLUMNS * (square + 1) + 2 * larger.fill + 2 * wall > room.width ||
          ROWS * (square + 1) + larger.rail + 2 * wall > room.height,
      ).toBe(true);
    },
  );

  it("centers the whole board in the room", () => {
    const shape = viewport(400, 300, 1);
    const room = roomInside(shape);

    const { board } = layoutOf(shape);

    const spare = {
      left: board.x - room.x,
      right: room.x + room.width - board.x - board.width,
      top: board.y - room.y,
      bottom: room.y + room.height - board.y - board.height,
    };
    expect({
      across: Math.abs(spare.left - spare.right) <= 1,
      down: Math.abs(spare.top - spare.bottom) <= 1,
    }).toEqual({ across: true, down: true });
  });

  it("gives the shell the whole board in CSS pixels", () => {
    const layout = layoutOf(viewport(400, 300, 2));

    expect(layout.css).toEqual({
      x: layout.board.x / 2,
      y: layout.board.y / 2,
      width: layout.board.width / 2,
      height: layout.board.height / 2,
    });
  });

  it("gives the sky and the tray in CSS pixels, for the layout check", () => {
    const layout = layoutOf(viewport(400, 300, 2));

    expect(layout.squaresCss).toEqual({
      x: layout.squares.x / 2,
      y: layout.squares.y / 2,
      width: layout.squares.width / 2,
      height: layout.squares.height / 2,
    });
  });

  it("lays out 8 squares across and 16 down, the sky's and the tray's", () => {
    const { squares, sky, tray, square } = layoutOf(viewport(400, 300, 1));

    expect({
      across: [squares.width, sky.width, tray.width],
      down: [squares.height, sky.height, tray.height],
    }).toEqual({
      across: [COLUMNS * square, COLUMNS * square, COLUMNS * square],
      down: [ROWS * square, SKY_ROWS * square, (ROWS - SKY_ROWS) * square],
    });
  });

  it("lays the sky at the top of the squares and the tray under it", () => {
    const { squares, sky, tray } = layoutOf(viewport(400, 300, 1));

    expect({
      sky: { x: sky.x, y: sky.y },
      tray: { x: tray.x, y: tray.y },
    }).toEqual({
      sky: { x: squares.x, y: squares.y },
      tray: { x: squares.x, y: sky.y + sky.height },
    });
  });

  it("stands a rail either side of the tray, as wide as its static, from the floor to its rise above the rim", () => {
    const { rails, tray, square } = layoutOf(viewport(390, 844, 3));
    const look = trayLookOf({ unit: square, pixelRatio: 3 });

    const rail = { y: tray.y - look.rise, width: look.fill };
    expect(rails).toEqual({
      left: { ...rail, x: tray.x - look.fill, height: tray.height + look.rise },
      right: {
        ...rail,
        x: tray.x + tray.width,
        height: tray.height + look.rise,
      },
    });
  });

  it("lays the floor under the tray and both rails, as thick as an empty rail", () => {
    const { floor, rails, tray, square } = layoutOf(viewport(390, 844, 3));

    expect(floor).toEqual({
      x: rails.left.x,
      y: tray.y + tray.height,
      width: rails.right.x + rails.right.width - rails.left.x,
      height: trayLookOf({ unit: square, pixelRatio: 3 }).rail,
    });
  });

  it("carries the tray's look at its square, as the board's atlas bakes it", () => {
    const { trayLook, square } = layoutOf(viewport(390, 844, 3));

    expect(trayLook).toEqual(trayLookOf({ unit: square, pixelRatio: 3 }));
  });

  it("makes the board the rails, the squares between them and the floor under them", () => {
    const { board, rails, squares, floor } = layoutOf(viewport(390, 844, 3));

    expect(board).toEqual({
      x: rails.left.x,
      y: squares.y,
      width: floor.width,
      height: floor.y + floor.height - squares.y,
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

  it("keeps a square a device pixel on a canvas too small for the board", () => {
    expect(layoutOf(viewport(4, 4, 1)).square).toBe(1);
  });
});
