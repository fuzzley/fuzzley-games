import type { Away, Place } from "./game";
import { DRESSING_ROOM, placeShown } from "./places";

describe("placeShown", () => {
  it.each<Away>([
    { kind: "dressingRoom", part: "seat" },
    { kind: "room", room: "bath", part: "window" },
    { kind: "frontDoor" },
  ])("shows the place the player is at, %j", (place) => {
    expect(placeShown(place)).toBe(place);
  });

  it("shows the place the house card was opened over under it", () => {
    const over: Away = { kind: "room", room: "kitchen", part: "corner" };

    expect(placeShown({ kind: "houseCard", over })).toBe(over);
  });

  it("shows the dressing room with the hats' shelf open under a house card over no place", () => {
    const card: Place = { kind: "houseCard" };

    expect(placeShown(card)).toEqual(DRESSING_ROOM);
  });
});
