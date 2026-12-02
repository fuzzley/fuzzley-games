// The 6 rooms of the house a player decorates, each as a game finds it.

import { isOneOf } from "@fz/core/records";
import type { Decor } from "../house/decor";

/** Every room of the house, in the order the design lists them. */
export const ROOM_IDS = [
  "loomRoom",
  "bedroom",
  "bath",
  "guestRoom",
  "parlor",
  "kitchen",
] as const satisfies readonly string[];

/** A room of the house, such as "parlor". */
export type RoomId = (typeof ROOM_IDS)[number];

/** Describes a room of the house: its name, the line under it and how a game finds it decorated. */
export interface Room {
  readonly id: RoomId;
  /** The word a player reads for it, on the house card and over the room. */
  readonly name: string;
  /** What a player reads under its name in the room. */
  readonly line: string;
  readonly decor: Decor;
}

/** Every room of the house, by its id, in the order the design lists them, each decorated as a game finds it. */
export const ROOMS = {
  loomRoom: {
    id: "loomRoom",
    name: "Loom room",
    line: "Up under the roof, where everything in the house is woven.",
    decor: {
      walls: { id: "woven" },
      floor: { id: "boards" },
      rug: { id: "runner", dye: "coral" },
      window: { id: "archedWindow", dye: "gold" },
      hanging: { id: "tapestry" },
      big: { id: "loom" },
      corner: { id: "yarnBasket" },
    },
  },
  bedroom: {
    id: "bedroom",
    name: "Bedroom",
    line: "For a long sleep after a long day of looking good.",
    decor: {
      walls: { id: "starsWall" },
      floor: { id: "carpet", dye: "blue" },
      rug: { id: "roundRug", dye: "gold" },
      window: { id: "moonWindow" },
      hanging: { id: "yarnShelf" },
      big: { id: "bed" },
      above: { id: "starMobile" },
    },
  },
  bath: {
    id: "bath",
    name: "Bath",
    line: "Fur takes a while to dry.",
    decor: {
      walls: { id: "tilesWall", dye: "teal" },
      floor: { id: "checkers" },
      rug: { id: "shag" },
      window: { id: "roundWindow" },
      hanging: { id: "mirror" },
      big: { id: "tub" },
      corner: { id: "cactus" },
    },
  },
  guestRoom: {
    id: "guestRoom",
    name: "Guest room",
    line: "Bare, until a guest says how they like it.",
    decor: { walls: { id: "paint" }, floor: { id: "boards" } },
  },
  parlor: {
    id: "parlor",
    name: "Parlor",
    line: "Where a guest waits to be dressed.",
    decor: {
      walls: { id: "stripes" },
      floor: { id: "boards" },
      rug: { id: "braided", dye: "coral" },
      window: { id: "squareWindow" },
      hanging: { id: "portrait" },
      big: { id: "sofa" },
      corner: { id: "floorLamp" },
      above: { id: "pendant" },
    },
  },
  kitchen: {
    id: "kitchen",
    name: "Kitchen",
    line: "Tea at 4, and crumbs in the fur by 5.",
    decor: {
      walls: { id: "tilesWall", dye: "cotton" },
      floor: { id: "checkers", dye: "coral" },
      window: { id: "windowBox" },
      hanging: { id: "clock" },
      big: { id: "stove" },
      corner: { id: "plant" },
      above: { id: "hangingPlant" },
    },
  },
} as const satisfies Readonly<Record<RoomId, Room>>;

/** Returns whether a value names one of the 6 rooms. */
export function isRoomId(value: unknown): value is RoomId {
  return isOneOf(value, ROOM_IDS);
}
