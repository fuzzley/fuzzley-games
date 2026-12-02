import type { Wishes } from "@fz/dress-up/rules/wishes";
import { type ShortDecor, decorOf } from "../../testing/rooms";
import { dyedSpots, looseFilled, roomGranted, roomGrants } from "./room_wishes";
import type { RoomWish, VisitWish } from "./wishes";

/** Describes a case of a guest's wish judged: what it is called, the wish, the room written short and whether the room grants it. */
interface Case {
  readonly name: string;
  readonly wish: RoomWish;
  readonly room: ShortDecor;
  readonly granted: boolean;
}

/** The guest room as a guest finds it: painted walls and floorboards. */
const STRIPPED = { walls: "paint", floor: "boards" } as const;

/** Cases of each of a guest's wishes. */
const CASES: readonly Case[] = [
  {
    name: "a rug, with one",
    wish: { ask: "spot", spot: "rug" },
    room: { ...STRIPPED, rug: "roundRug" },
    granted: true,
  },
  {
    name: "a rug, with a window alone",
    wish: { ask: "spot", spot: "rug" },
    room: { ...STRIPPED, window: "squareWindow" },
    granted: false,
  },
  {
    name: "nothing overhead, with a rug",
    wish: { ask: "bare", spot: "above" },
    room: { ...STRIPPED, rug: "roundRug" },
    granted: true,
  },
  {
    name: "nothing overhead, with a lamp",
    wish: { ask: "bare", spot: "above" },
    room: { ...STRIPPED, above: "pendant" },
    granted: false,
  },
  {
    name: "a bed, with one",
    wish: { ask: "thing", id: "bed" },
    room: { ...STRIPPED, big: "bed" },
    granted: true,
  },
  {
    name: "a bed, with a sofa",
    wish: { ask: "thing", id: "bed" },
    room: { ...STRIPPED, big: "sofa" },
    granted: false,
  },
  {
    name: "starry walls, with them",
    wish: { ask: "thing", id: "starsWall" },
    room: { walls: "starsWall", floor: "boards" },
    granted: true,
  },
  {
    name: "2 garden things, with 2",
    wish: { ask: "style", style: "garden", count: 2 },
    room: { ...STRIPPED, rug: "braided", corner: "plant" },
    granted: true,
  },
  {
    name: "2 garden things, with 1",
    wish: { ask: "style", style: "garden", count: 2 },
    room: { ...STRIPPED, rug: "braided", corner: "vase" },
    granted: false,
  },
  {
    name: "2 starry things, the walls one of them",
    wish: { ask: "style", style: "starry", count: 2 },
    room: { walls: "starsWall", floor: "boards", rug: "starRug" },
    granted: true,
  },
  {
    name: "2 cozy things, the floor one of them",
    wish: { ask: "style", style: "cozy", count: 2 },
    room: { walls: "paint", floor: "carpet", rug: "roundRug" },
    granted: true,
  },
  {
    name: "nothing fancy, with nothing fancy",
    wish: { ask: "noStyle", style: "fancy" },
    room: { ...STRIPPED, big: "sofa" },
    granted: true,
  },
  {
    name: "nothing fancy, with striped walls",
    wish: { ask: "noStyle", style: "fancy" },
    room: { walls: "stripes", floor: "boards" },
    granted: false,
  },
  {
    name: "nothing silly, with a checkered floor",
    wish: { ask: "noStyle", style: "silly" },
    room: { walls: "paint", floor: "checkers" },
    granted: false,
  },
  {
    name: "2 blue things, blue as they come",
    wish: { ask: "dye", dye: "blue", count: 2 },
    room: { walls: "tilesWall", floor: "boards", rug: "runner" },
    granted: true,
  },
  {
    name: "2 blue things, the walls and floor dyed blue",
    wish: { ask: "dye", dye: "blue", count: 2 },
    room: {
      walls: { id: "paint", dye: "blue" },
      floor: { id: "boards", dye: "blue" },
    },
    granted: true,
  },
  {
    name: "2 blue things, with 1",
    wish: { ask: "dye", dye: "blue", count: 2 },
    room: { walls: { id: "paint", dye: "blue" }, floor: "boards" },
    granted: false,
  },
  {
    name: "walls and rug in one color, coral",
    wish: { ask: "sameDye", spots: ["walls", "rug"] },
    room: {
      walls: { id: "paint", dye: "coral" },
      floor: "boards",
      rug: "roundRug",
    },
    granted: true,
  },
  {
    name: "walls and rug in one color, in 2",
    wish: { ask: "sameDye", spots: ["walls", "rug"] },
    room: { ...STRIPPED, rug: "roundRug" },
    granted: false,
  },
  {
    name: "walls and rug in one color, with no rug",
    wish: { ask: "sameDye", spots: ["walls", "rug"] },
    room: STRIPPED,
    granted: false,
  },
  {
    name: "a rug and a window in one color, with neither",
    wish: { ask: "sameDye", spots: ["rug", "window"] },
    room: STRIPPED,
    granted: false,
  },
  {
    name: "something in every spot, with all",
    wish: { ask: "full" },
    room: {
      ...STRIPPED,
      window: "squareWindow",
      hanging: "clock",
      above: "pendant",
      rug: "roundRug",
      big: "bed",
      corner: "plant",
    },
    granted: true,
  },
  {
    name: "something in every spot, with nothing overhead",
    wish: { ask: "full" },
    room: {
      ...STRIPPED,
      window: "squareWindow",
      hanging: "clock",
      rug: "roundRug",
      big: "bed",
      corner: "plant",
    },
    granted: false,
  },
];

describe("roomGrants", () => {
  it.each(CASES)(
    "judges $name as granted: $granted",
    ({ wish, room, granted }) => {
      expect(roomGrants(wish, decorOf(room))).toBe(granted);
    },
  );
});

describe("roomGranted", () => {
  /** A guest's wishes: a bed, a rug, and a secret one for a window. */
  const WISHES: Wishes<VisitWish<RoomWish>> = [
    { words: "A bed", wish: { ask: "thing", id: "bed" } },
    { words: "A rug", wish: { ask: "spot", spot: "rug" } },
    {
      words: "A window",
      secret: true,
      hint: "I like to look out.",
      wish: { ask: "spot", spot: "window" },
    },
  ];

  it("judges each of a guest's wishes, in their order", () => {
    const room = decorOf({ ...STRIPPED, rug: "braided" });

    expect(roomGranted(WISHES, room)).toStrictEqual([false, true, false]);
  });

  it("judges a secret wish by the wish it keeps", () => {
    const room = decorOf({ ...STRIPPED, big: "bed", window: "shutters" });

    expect(roomGranted(WISHES, room)).toStrictEqual([true, false, true]);
  });
});

describe("dyedSpots", () => {
  it("counts the spots that hold a thing showing a dye", () => {
    const room = decorOf({
      walls: { id: "paint", dye: "blue" },
      floor: { id: "boards", dye: "blue" },
      rug: { id: "braided", dye: "coral" },
    });

    expect(dyedSpots(room, "blue")).toBe(2);
  });
});

describe("looseFilled", () => {
  it("counts the spots that may be left bare and hold something, not the walls or the floor", () => {
    const room = decorOf({ ...STRIPPED, rug: "braided", big: "bed" });

    expect(looseFilled(room)).toBe(2);
  });
});
