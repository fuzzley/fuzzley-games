// A cake made up for the library's specs, so each piece is tried as another
// game would use it, never with a game's own catalog: the cake's things,
// the slots they go in, the dyes they come in, and which slots must hold
// something.

import type { Placed, SlotRules, ThingOf } from "../../rules/slots";

/** The slots of the made-up cake that hold one thing each. */
export const CAKE_SLOTS = [
  "topper",
  "ribbon",
  "stand",
] as const satisfies readonly string[];

/** A slot of the made-up cake that holds one thing, such as "topper". */
export type CakeSlot = (typeof CAKE_SLOTS)[number];

/** Every dye of the made-up cake, in the order its swatches show them. */
export const CAKE_DYES = [
  "cream",
  "berry",
  "lemon",
  "mint",
  "cocoa",
] as const satisfies readonly string[];

/** A dye of the made-up cake, such as "mint". */
export type CakeDye = (typeof CAKE_DYES)[number];

/** Every thing that goes on the made-up cake, its toppers, ribbons and stands in turn. */
export const CAKE_THING_IDS = [
  "candle",
  "cherry",
  "flag",
  "bow",
  "lace",
  "plate",
  "tray",
] as const satisfies readonly string[];

/** A thing that goes on the made-up cake, such as "candle". */
export type CakeThingId = (typeof CAKE_THING_IDS)[number];

/** Each thing that goes on the made-up cake, by its id: its name, its slot and the dye it comes in. */
export const CAKE_THINGS = {
  candle: { id: "candle", name: "Candle", slot: "topper", dye: "lemon" },
  cherry: { id: "cherry", name: "Cherry", slot: "topper", dye: "berry" },
  flag: { id: "flag", name: "Flag", slot: "topper", dye: "mint" },
  bow: { id: "bow", name: "Bow", slot: "ribbon", dye: "berry" },
  lace: { id: "lace", name: "Lace", slot: "ribbon", dye: "cream" },
  plate: { id: "plate", name: "Plate", slot: "stand", dye: "cream" },
  tray: { id: "tray", name: "Tray", slot: "stand", dye: "cocoa" },
} as const satisfies Readonly<
  Record<CakeThingId, ThingOf<CakeThingId, CakeSlot, CakeDye>>
>;

/** Which of the made-up cake's slots must hold something: its stand alone. */
export const CAKE_RULES = {
  topper: { must: false },
  ribbon: { must: false },
  stand: { must: true },
} as const satisfies SlotRules<CakeSlot>;

/** Describes a thing on the made-up cake, with the dye it was given where not its own, and `lit` while it burns, as a candle may. */
export interface OnCake extends Placed<CakeThingId, CakeDye> {
  readonly lit?: true;
}

/** Describes the made-up cake: its flavor, which is no slot's, a thing in each slot that holds one, and its stand always. */
export interface Cake {
  readonly flavor: "vanilla" | "lemon";
  readonly topper?: OnCake;
  readonly ribbon?: OnCake;
  readonly stand: OnCake;
}

/** The plain made-up cake: vanilla, on a plate, with nothing else on it. */
export const PLAIN_CAKE: Cake = { flavor: "vanilla", stand: { id: "plate" } };
