import { stepsOf, withStep } from "@fz/core/undo";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { gameBegun } from "../game/act";
import { type Game, UNDO_DEPTH } from "../game/game";
import type { Decor } from "./decor";
import { GUEST_ROOM, guestInPlay, strippedForGuest } from "./guest_room";
import { NEW_HOUSE } from "./new_house";

/** The guest room as the last guest left it. */
const DONE_UP = decorOf({
  walls: "starsWall",
  floor: "carpet",
  window: "moonWindow",
  big: "bed",
});

/** A game whose guest room was done up for the last guest, with steps for Undo in it and in the bath. */
const GAME: Game = {
  ...gameBegun({ ...NEW_HOUSE, guestRoom: DONE_UP }),
  undo: {
    look: stepsOf(UNDO_DEPTH),
    rooms: {
      ...gameBegun(NEW_HOUSE).undo.rooms,
      guestRoom: withStep(stepsOf<Decor>(UNDO_DEPTH), NEW_HOUSE.guestRoom),
      bath: withStep(stepsOf<Decor>(UNDO_DEPTH), NEW_HOUSE.kitchen),
    },
  },
};

describe("GUEST_ROOM", () => {
  it("is the guest room id", () => {
    expect(GUEST_ROOM).toBe("guestRoom");
  });
});

describe("strippedForGuest", () => {
  it("strips the guest room to painted walls and floorboards", () => {
    const stripped = strippedForGuest(GAME);

    expect(stripped.house).toStrictEqual({
      ...GAME.house,
      guestRoom: { walls: { id: "paint" }, floor: { id: "boards" } },
    });
  });

  it("lets go of the guest room's steps for Undo, and keeps the other rooms'", () => {
    const stripped = strippedForGuest(GAME);

    expect(stripped.undo).toStrictEqual({
      ...GAME.undo,
      rooms: { ...GAME.undo.rooms, guestRoom: stepsOf(UNDO_DEPTH) },
    });
  });

  it("leaves the game handed as it was", () => {
    const before = structuredClone(GAME);

    strippedForGuest(GAME);

    expect(GAME).toStrictEqual(before);
  });
});

describe("guestInPlay", () => {
  it("says a guest is in play", () => {
    const game: Game = {
      ...GAME,
      visit: { visit: "guest:first-guest", arrived: lookOf({}) },
    };

    expect(guestInPlay(game)).toBe(true);
  });

  it("says no guest is in play while a request is", () => {
    const game: Game = {
      ...GAME,
      visit: { visit: "request:first-customer", arrived: lookOf({}) },
    };

    expect(guestInPlay(game)).toBe(false);
  });

  it("says no guest is in play with no visit", () => {
    expect(guestInPlay(GAME)).toBe(false);
  });
});
