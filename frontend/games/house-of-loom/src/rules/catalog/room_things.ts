// The 60 things a room holds, by spot, the record each is listed with, and
// how one answers a tap. A thing's drawing is the view's.

import { isOneOf } from "@fz/core/records";
import type { ThingOf } from "@fz/dress-up/rules/slots";
import type { DyeId } from "./dyes";
import type { SpotId } from "./spots";
import type { StyleId } from "./styles";

/** Every thing a room holds, its walls, floors, windows, wall things, things above, rugs, furniture and corners in turn, each in the order its shelf shows them. */
export const ROOM_THING_IDS = [
  "paint",
  "stripes",
  "dots",
  "panels",
  "woven",
  "starsWall",
  "tilesWall",
  "boards",
  "checkers",
  "carpet",
  "mat",
  "squareWindow",
  "roundWindow",
  "archedWindow",
  "shutters",
  "moonWindow",
  "windowBox",
  "tapestry",
  "portrait",
  "clock",
  "yarnShelf",
  "bunting",
  "mirror",
  "cobweb",
  "pennant",
  "starMap",
  "pendant",
  "paperLantern",
  "starMobile",
  "hangingPlant",
  "flags",
  "chandelier",
  "paperBats",
  "roundRug",
  "braided",
  "runner",
  "starRug",
  "flowerRug",
  "patchwork",
  "shag",
  "sofa",
  "bed",
  "loom",
  "stove",
  "tub",
  "bookshelf",
  "teaTable",
  "toyChest",
  "wardrobe",
  "goal",
  "deckChair",
  "floorLamp",
  "plant",
  "yarnBasket",
  "vase",
  "cactus",
  "telescope",
  "jackLantern",
  "ballBin",
  "rockingHorse",
] as const satisfies readonly string[];

/** A thing a room holds, such as "sofa". */
export type RoomThingId = (typeof ROOM_THING_IDS)[number];

/** Every way a room thing moves as it answers a tap. */
export const ANSWER_MOVES = [
  "swing",
  "rock",
  "bounce",
  "flutter",
  "pulse",
] as const satisfies readonly string[];

/** A way a room thing moves as it answers a tap, such as "rock". */
export type AnswerMove = (typeof ANSWER_MOVES)[number];

/** Every sound a room thing answers a tap with, less the "answer-" its sound's name begins with. */
export const ANSWER_SOUNDS = [
  "swish",
  "tink",
  "tinkle",
  "twinkle",
  "tick",
  "creak",
  "boing",
  "rustle",
  "click",
  "splash",
  "whistle",
  "clack",
] as const satisfies readonly string[];

/** A sound a room thing answers a tap with, such as "creak". */
export type AnswerSound = (typeof ANSWER_SOUNDS)[number];

/** Everything that flies from a room thing as it answers a tap. */
export const ANSWER_EFFECTS = [
  "stars",
  "drops",
  "steam",
] as const satisfies readonly string[];

/** What flies from a room thing as it answers a tap, such as "steam". */
export type AnswerEffect = (typeof ANSWER_EFFECTS)[number];

/** Describes how a room thing answers a tap. */
export interface Answer {
  readonly move: AnswerMove;
  readonly sound: AnswerSound;
  /** What flies from it, where anything does. */
  readonly effect?: AnswerEffect;
  /**
   * Where its light falls once lit, where it has one, which a tap switches:
   * the middle across and down and the radius, each a share of half its
   * picture's width from the picture's middle.
   */
  readonly light?: readonly [number, number, number];
  /** What a player sees, in words. */
  readonly does: string;
}

/** Describes a thing a room holds, as the catalog lists it: its spot, the slot of a room, its styles, the dye it comes in, and how it answers a tap, where it does. */
export interface RoomThing extends ThingOf<RoomThingId, SpotId, DyeId> {
  readonly styles: readonly StyleId[];
  readonly answer?: Answer;
}

/** Returns whether a value names one of the 60 things a room holds. */
export function isRoomThingId(value: unknown): value is RoomThingId {
  return isOneOf(value, ROOM_THING_IDS);
}
