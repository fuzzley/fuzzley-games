import { designPart } from "../../testing/design_files";
import { ROOM_IDS, isRoomId } from "./rooms";

describe("ROOM_IDS", () => {
  it("lists the design's 6 rooms, in its order", () => {
    const rooms = designPart("art/room.mjs", "export const ROOMS", "];");

    expect(ROOM_IDS).toEqual(
      [...rooms.matchAll(/^ {4}id: "(\w+)"/gm)].map(([, id]) => id),
    );
  });
});

describe("isRoomId", () => {
  it.each(ROOM_IDS)("takes %s", (id) => {
    expect(isRoomId(id)).toBe(true);
  });

  it.each(["attic", "Bath", "toString", "", 0, null])("refuses %j", (value) => {
    expect(isRoomId(value)).toBe(false);
  });
});
