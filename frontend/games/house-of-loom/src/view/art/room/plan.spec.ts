import { designPart } from "../../../testing/design_files";
import { FLOOR_LINE, ROOM_SIDE, SPOT_BOXES } from "./plan";

/** The design's room plan, from where its wall meets its floor to its spots. */
const PLAN = designPart("art/room-plan.mjs", "export const FLOOR_LINE", "});");

describe("SPOT_BOXES", () => {
  it("boxes each spot as the design's plan does, back to front", () => {
    expect(
      Object.entries(SPOT_BOXES).map(([spot, { x, y, width, height }]) => [
        spot,
        [x, y, width, height],
      ]),
    ).toEqual(
      [...PLAN.matchAll(/^ {2}(\w+): \{.*box: \[([-\d, ]+)\]/gm)].map(
        ([, spot, box]) => [spot, (box ?? "").split(",").map(Number)],
      ),
    );
  });

  it("boxes a room's walls across its whole side", () => {
    expect(SPOT_BOXES.walls.width).toBe(ROOM_SIDE);
  });
});

describe("FLOOR_LINE", () => {
  it("meets the wall and the floor where the design's plan does, the walls' box ending and the floor's starting", () => {
    expect([
      FLOOR_LINE,
      SPOT_BOXES.walls.y + SPOT_BOXES.walls.height,
      SPOT_BOXES.floor.y,
    ]).toEqual([
      Number(/export const FLOOR_LINE = (\d+);/.exec(PLAN)?.[1]),
      FLOOR_LINE,
      FLOOR_LINE,
    ]);
  });
});
