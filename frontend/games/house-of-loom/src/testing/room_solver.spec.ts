import { createXorshift } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import type { RoomThingId } from "../rules/catalog/room_things";
import type { Decor } from "../rules/house/decor";
import { judgeRoom } from "../rules/judge/judge";
import type { RoomWish } from "../rules/judge/wishes";
import { GUESTS } from "../rules/visits/guests";
import type { GuestVisit } from "../rules/visits/visit";
import { roomThingsAt } from "./owned_at";
import { BARE_ROOM, fewestRoomThings, roomNearness } from "./room_solver";
import { decorOf } from "./rooms";

/** Returns a guest of the game's, by its number. */
function guest(number: number): GuestVisit {
  return itemAt(GUESTS, number - 1).data;
}

/** Returns how near a room is to granting a guest's wish. */
function roomNear(wish: RoomWish, decor: Decor): number {
  return roomNearness({ words: "", wish }, decor);
}

describe("roomNearness", () => {
  it("counts a wish granted as 1", () => {
    expect(
      roomNear(
        { ask: "spot", spot: "rug" },
        { ...BARE_ROOM, rug: { id: "braided" } },
      ),
    ).toBe(1);
  });

  it("counts a wish for things of a style not yet granted as the share of them a room has", () => {
    const decor = decorOf({
      walls: "woven",
      floor: "boards",
      big: "sofa",
      corner: "plant",
    });

    expect(roomNear({ ask: "style", style: "cozy", count: 3 }, decor)).toBe(
      2 / 3,
    );
  });

  it("counts a wish for things in a dye not yet granted as the share of them a room has, each thing's dye its own where it was given none", () => {
    const decor = decorOf({
      walls: { id: "paint", dye: "blue" },
      floor: "boards",
      rug: "runner",
      corner: { id: "vase", dye: "gold" },
    });

    expect(roomNear({ ask: "dye", dye: "blue", count: 3 }, decor)).toBe(2 / 3);
  });

  it("counts a wish for every spot filled not yet granted as the share of the spots that may be bare a room fills", () => {
    const decor = decorOf({
      walls: "paint",
      floor: "boards",
      rug: "braided",
      big: "sofa",
    });

    expect(roomNear({ ask: "full" }, decor)).toBe(2 / 6);
  });

  it.each([
    { ask: "spot", spot: "window" },
    { ask: "bare", spot: "big" },
    { ask: "thing", id: "loom" },
    { ask: "noStyle", style: "cozy" },
    { ask: "sameDye", spots: ["walls", "rug"] },
  ] satisfies readonly RoomWish[])(
    "counts a wish of the kind $ask not yet granted as 0, since it counts nothing",
    (wish) => {
      const decor = decorOf({ walls: "woven", floor: "boards", big: "sofa" });

      expect(roomNear(wish, decor)).toBe(0);
    },
  );
});

describe("fewestRoomThings", () => {
  it("finds a room granting all 3 wishes with default climb limits", () => {
    const found = fewestRoomThings(
      guest(1),
      roomThingsAt(1),
      createXorshift(42),
    );

    expect(
      found && {
        things: Object.keys(found.decor).length - 2,
        stars: judgeRoom(guest(1).wishes, found.decor).stars,
      },
    ).toEqual({ things: found?.things, stars: 3 });
  });

  it("returns undefined where climbs or steps are too few to grant all 3 wishes", () => {
    expect(
      fewestRoomThings(guest(1), roomThingsAt(1), createXorshift(42), {
        climbs: 0,
      }),
    ).toBeUndefined();
    expect(
      fewestRoomThings(guest(1), roomThingsAt(1), createXorshift(42), {
        climbs: 1,
        steps: 2,
      }),
    ).toBeUndefined();
  });

  it("returns undefined where owned room things cannot grant all 3 wishes", () => {
    const owned: ReadonlySet<RoomThingId> = new Set(
      [...roomThingsAt(6)].filter((id) => id !== "loom"),
    );

    expect(
      fewestRoomThings(guest(6), owned, createXorshift(7), {
        climbs: 2,
        steps: 100,
      }),
    ).toBeUndefined();
  });
});
