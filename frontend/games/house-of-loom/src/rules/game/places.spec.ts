import { NEW_HOUSE } from "../house/new_house";
import { gameBegun } from "./act";
import type { Away, Place, ShelfPlace } from "./game";
import {
  DRESSING_ROOM,
  dressingRoomFrom,
  movedTo,
  overOf,
  placeShown,
  roomEntered,
} from "./places";

describe("placeShown", () => {
  it.each<Away>([
    { kind: "dressingRoom", part: "seat" },
    { kind: "room", room: "bath", part: "window" },
  ])("shows the place the player is at, %j", (place) => {
    expect(placeShown(place)).toBe(place);
  });

  it("shows the place the front door was come to over under it", () => {
    const over: ShelfPlace = { kind: "room", room: "kitchen", part: "rug" };

    expect(placeShown({ kind: "frontDoor", over })).toBe(over);
  });

  it("shows the dressing room with the hats' shelf open under a front door come to over no place", () => {
    expect(placeShown({ kind: "frontDoor" })).toEqual(DRESSING_ROOM);
  });

  it("shows the place under the front door under a house card opened over it", () => {
    const over: ShelfPlace = { kind: "dressingRoom", part: "neck" };

    expect(
      placeShown({ kind: "houseCard", over: { kind: "frontDoor", over } }),
    ).toBe(over);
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

  it("keeps the shelf open in the dressing room under the house card opened over it", () => {
    const over: ShelfPlace = { kind: "dressingRoom", part: "neck" };

    expect(dressingRoomFrom({ kind: "houseCard", over })).toBe(over);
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

describe("roomEntered", () => {
  it("opens the furniture's shelf in the room gone into", () => {
    expect(roomEntered("bath")).toEqual({
      kind: "room",
      room: "bath",
      part: "big",
    });
  });
});

describe("overOf", () => {
  it("goes back to the place the house card was opened over", () => {
    const over: Away = { kind: "frontDoor" };

    expect(overOf({ kind: "houseCard", over })).toBe(over);
  });

  it("goes back to the place the front door was come to over", () => {
    const over: ShelfPlace = { kind: "room", room: "bath", part: "rug" };

    expect(overOf({ kind: "frontDoor", over })).toBe(over);
  });

  it.each<Place>([{ kind: "houseCard" }, { kind: "frontDoor" }])(
    "goes back to the dressing room with the hats' shelf open from %j, come to over no place",
    (place) => {
      expect(overOf(place)).toBe(DRESSING_ROOM);
    },
  );

  it.each<Place>([DRESSING_ROOM, { kind: "room", room: "bath", part: "rug" }])(
    "has no place to go back to from %j",
    (place) => {
      expect(overOf(place)).toBeNull();
    },
  );
});
