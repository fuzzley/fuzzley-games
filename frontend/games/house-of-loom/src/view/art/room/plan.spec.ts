import { FLOOR_LINE, ROOM_SIDE, SPOT_BOXES } from "./plan";

describe("SPOT_BOXES", () => {
  it("boxes each spot back to front at its pinned room coordinates", () => {
    expect(
      Object.entries(SPOT_BOXES).map(([spot, { x, y, width, height }]) => [
        spot,
        [x, y, width, height],
      ]),
    ).toEqual([
      ["walls", [-200, -200, 400, 290]],
      ["floor", [-200, 90, 400, 110]],
      ["window", [-170, -160, 124, 124]],
      ["hanging", [52, -158, 116, 104]],
      ["above", [-70, -200, 140, 84]],
      ["rug", [-130, 118, 260, 72]],
      ["big", [-198, -40, 128, 196]],
      ["corner", [100, 0, 96, 156]],
    ]);
  });

  it("boxes a room's walls across its whole side", () => {
    expect(SPOT_BOXES.walls.width).toBe(ROOM_SIDE);
  });
});

describe("FLOOR_LINE", () => {
  it("meets the wall and the floor at 90, where the walls end and the floor begins", () => {
    expect([
      FLOOR_LINE,
      SPOT_BOXES.walls.y + SPOT_BOXES.walls.height,
      SPOT_BOXES.floor.y,
    ]).toEqual([90, FLOOR_LINE, FLOOR_LINE]);
  });
});
