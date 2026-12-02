import { stepsOf, withStep } from "@fz/core/undo";
import { isRecord } from "@fz/core/json";
import { designExport, designJson } from "../../testing/design_files";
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

/** Returns the guest room as the design's guests find it. */
function designGuestRoom(): unknown {
  const guests = designJson("requests/guests.json");
  return isRecord(guests) ? guests["startsAs"] : undefined;
}

describe("GUEST_ROOM", () => {
  it("is the room the design's guests stay in", async () => {
    expect(GUEST_ROOM).toBe(
      await designExport("sketch/house.mjs", "GUEST_ROOM"),
    );
  });
});

describe("strippedForGuest", () => {
  it("strips the guest room to painted walls and floorboards, as the design's guests find it", () => {
    const stripped = strippedForGuest(GAME);

    expect(stripped.house).toStrictEqual({
      ...GAME.house,
      guestRoom: designGuestRoom(),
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
