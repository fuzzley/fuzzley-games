import { NEW_HOUSE } from "../house/new_house";
import { gameBegun } from "./act";
import type { Away, Place } from "./game";
import { DRESSING_ROOM, dressingRoomFrom, movedTo, placeShown } from "./places";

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

describe("dressingRoomFrom", () => {
  it("keeps the shelf open where the player is in the dressing room", () => {
    const place: Away = { kind: "dressingRoom", part: "seat" };

    expect(dressingRoomFrom(place)).toBe(place);
  });

  it.each<Place>([
    { kind: "room", room: "bath", part: "window" },
    { kind: "frontDoor" },
    { kind: "houseCard" },
  ])("opens the hats' shelf, as a game begins, from %j", (place) => {
    expect(dressingRoomFrom(place)).toEqual(DRESSING_ROOM);
  });
});

describe("movedTo", () => {
  it("moves the player to a place, saying where from, the rest of the game as handed", () => {
    const game = gameBegun(NEW_HOUSE);
    const to: Away = { kind: "room", room: "parlor", part: "big" };

    expect(movedTo(game, to)).toEqual({
      game: { ...game, place: to },
      change: { kind: "moved", from: DRESSING_ROOM, to },
    });
  });
});
