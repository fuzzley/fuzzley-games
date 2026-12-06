import catalogs from "../../testing/fixtures/catalogs.json";
import { ROOM_IDS } from "../catalog/rooms";
import { BARE, CLING_SPOTS, isClung, roomOf, roomSetting } from "./look";

describe("CLING_SPOTS", () => {
  it("lists the 8 places a clinger sticks, in the order they fill", () => {
    expect(CLING_SPOTS).toEqual(catalogs.clingSpots);
  });
});

describe("BARE", () => {
  it("is the pinned plain fuzzball", () => {
    expect(BARE).toEqual(catalogs.bare);
  });
});

describe("roomSetting", () => {
  it("names a room as a look stands in it", () => {
    expect(roomSetting("guestRoom")).toBe("room:guestRoom");
  });
});

describe("roomOf", () => {
  it.each(ROOM_IDS)("is the room a setting names, the %s", (room) => {
    expect(roomOf(`room:${room}`)).toBe(room);
  });
});

describe("isClung", () => {
  it.each([
    ["a clinger in its place", { id: "daisy", at: 10, out: 1, turn: 0 }, true],
    ["a thing worn", { id: "beanie" }, false],
  ] as const)("tells %s", (_, thing, clung) => {
    expect(isClung(thing)).toBe(clung);
  });
});
