import { isListOf, isRecord } from "@fz/core/json";
import { designModule, designPart } from "../../testing/design_files";
import type { Decor } from "../house/decor";
import { ROOMS, ROOM_IDS, isRoomId } from "./rooms";
import { ROOM_THINGS } from "./room_things";
import { SPOT_IDS, type SpotId } from "./spots";

/** Returns the spots of a room that hold a thing of another spot's. */
function misplacedIn(decor: Decor): readonly SpotId[] {
  return SPOT_IDS.filter((spot) => {
    const placed = decor[spot];
    return placed !== undefined && ROOM_THINGS[placed.id].slot !== spot;
  });
}

describe("ROOM_IDS", () => {
  it("lists the design's 6 rooms, in its order", () => {
    const rooms = designPart("art/room.mjs", "export const ROOMS", "];");

    expect(ROOM_IDS).toEqual(
      [...rooms.matchAll(/^ {4}id: "(\w+)"/gm)].map(([, id]) => id),
    );
  });
});

describe("ROOMS", () => {
  it("lists each room as the design does: its name, its line and how a game finds it decorated", async () => {
    const { ROOMS: rooms } = await designModule("art/room.mjs");
    const design = isListOf(rooms, isRecord)
      ? rooms.map(({ id, name, line, decor }) => ({ id, name, line, decor }))
      : [];

    expect(ROOM_IDS.map((id) => ROOMS[id])).toStrictEqual(design);
  });

  it.each(ROOM_IDS)("puts each of the %s's things in its own spot", (id) => {
    expect(misplacedIn(ROOMS[id].decor)).toEqual([]);
  });

  it("starts the guest room bare but for its walls and floor", () => {
    expect(ROOMS.guestRoom.decor).toEqual({
      walls: { id: "paint" },
      floor: { id: "boards" },
    });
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
