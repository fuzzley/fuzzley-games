import catalogs from "../../testing/fixtures/catalogs.json";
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
  it("lists the 6 rooms, in order", () => {
    expect(ROOM_IDS).toEqual(catalogs.rooms.map(({ id }) => id));
  });
});

describe("ROOMS", () => {
  it("lists each room with its pinned name, line, and starting decor", () => {
    expect(ROOM_IDS.map((id) => ROOMS[id])).toStrictEqual(catalogs.rooms);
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
