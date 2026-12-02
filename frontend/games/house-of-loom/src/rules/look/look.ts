// A look: a fuzzball's fur, what it wears in each slot, the clingers stuck
// in its fur and what it stands on. A look is kept, so a field it leaves
// out is one that holds nothing.

import { isOneOf, itemAt } from "@fz/core/records";
import type { Placed as PlacedOf } from "@fz/dress-up/rules/slots";
import { type BackdropId, isBackdropId } from "../catalog/backdrops";
import type { Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import { ROOM_IDS, type RoomId } from "../catalog/rooms";
import type { ThingId } from "../catalog/wardrobe";

/** Describes a thing worn in a slot, with the dye it was given where that is not the one it comes in. */
export type Worn = PlacedOf<ThingId, DyeId>;

/** Describes a place in the fur a clinger sticks: its angle, in degrees clockwise from straight up, its distance from the middle, as a share of the body's radius, and the degrees it is turned. */
export interface ClingSpot {
  readonly at: number;
  readonly out: number;
  readonly turn: number;
}

/** Describes a clinger stuck in the fur, and where. */
export interface Clung extends Worn, ClingSpot {}

/** Where a look stands in a room of the house, as `room:<id>`. */
export type RoomSetting = `room:${RoomId}`;

/** Where a look stands: one of the 9 backdrops, or a room of the house. */
export type Setting = BackdropId | RoomSetting;

/** Describes a look: its fur, a thing in each slot that holds one, its clingers and where it stands. */
export interface Look {
  readonly cut: CutId;
  readonly dye: DyeId;
  readonly pattern: PatternId;
  /** The second dye its pattern takes, where it was given one. */
  readonly second?: DyeId;
  readonly charge: Charge;
  readonly hat?: Worn;
  readonly glasses?: Worn;
  readonly neck?: Worn;
  readonly face?: Worn;
  readonly seat?: Worn;
  /** Its clingers, in the order they stuck. */
  readonly clingers: readonly Clung[];
  readonly backdrop: Setting;
}

/** The 8 places a clinger sticks in the fur, in the order they fill. */
export const CLING_SPOTS = [
  { at: -62, out: 0.98, turn: -14 },
  { at: 64, out: 0.96, turn: 12 },
  { at: -108, out: 0.92, turn: 8 },
  { at: 112, out: 0.9, turn: -10 },
  { at: -30, out: 1.04, turn: -6 },
  { at: 34, out: 1.04, turn: 9 },
  { at: -146, out: 0.9, turn: 16 },
  { at: 150, out: 0.9, turn: -18 },
] as const satisfies readonly ClingSpot[];

/** The plain fuzzball every look starts from: round, blue, plain, Soft, wearing nothing, on the Plain backdrop. */
export const BARE: Look = {
  cut: "round",
  dye: "blue",
  pattern: "plain",
  charge: 1,
  clingers: [],
  backdrop: "plain",
};

/** Returns where a look stands in a room of the house, as Dress up and the backdrop's shelf name it. */
export function roomSetting(room: RoomId): RoomSetting {
  return `room:${room}`;
}

/** Each setting that names a room of the house, in the order the rooms are listed. */
const ROOM_SETTINGS = ROOM_IDS.map(roomSetting);

/** Returns whether a value names where a look stands: a backdrop, or a room of the house as `room:<id>`. */
export function isSetting(value: unknown): value is Setting {
  return isBackdropId(value) || isOneOf(value, ROOM_SETTINGS);
}

/** Returns the room of the house a setting names. */
export function roomOf(setting: RoomSetting): RoomId {
  return itemAt(ROOM_IDS, ROOM_SETTINGS.indexOf(setting));
}

/** Returns whether a thing worn is a clinger, stuck in a place in the fur, or flying to one. */
export function isClung(thing: Worn): thing is Clung {
  return "at" in thing && "out" in thing && "turn" in thing;
}
