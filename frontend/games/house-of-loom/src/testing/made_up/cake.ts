// A cake made up for the specs of the pieces generic over what they hold,
// so each is tried apart from the game's own catalog: the cake's things,
// the slots they go in, the dyes they come in, which slots must hold
// something, and the places its decorations stick.

import type { Placed, SlotRules, ThingOf } from "../../rules/slots/slots";

/** The slots of the made-up cake that hold one thing each. */
export const CAKE_SLOTS = [
  "topper",
  "ribbon",
  "stand",
] as const satisfies readonly string[];

/** A slot of the made-up cake that holds one thing, such as "topper". */
export type CakeSlot = (typeof CAKE_SLOTS)[number];

/** A slot a thing of the made-up cake goes in: one that holds one thing, or its decorations. */
export type CakeThingSlot = CakeSlot | "decorations";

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

/** Every thing that goes on the made-up cake, its toppers, ribbons, stands and decorations in turn. */
export const CAKE_THING_IDS = [
  "candle",
  "cherry",
  "flag",
  "bow",
  "lace",
  "plate",
  "tray",
  "rose",
  "leaf",
  "pearl",
  "heart",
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
  rose: { id: "rose", name: "Rose", slot: "decorations", dye: "berry" },
  leaf: { id: "leaf", name: "Leaf", slot: "decorations", dye: "mint" },
  pearl: { id: "pearl", name: "Pearl", slot: "decorations", dye: "cream" },
  heart: { id: "heart", name: "Heart", slot: "decorations", dye: "berry" },
} as const satisfies Readonly<
  Record<CakeThingId, ThingOf<CakeThingId, CakeThingSlot, CakeDye>>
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

/** Describes a place on the made-up cake's side a decoration sticks: across and up from its middle. */
export interface CakeSpot {
  readonly x: number;
  readonly y: number;
}

/** The 3 places a decoration sticks on the made-up cake's side, in the order they fill. */
export const CAKE_SPOTS = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
] as const satisfies readonly CakeSpot[];

/** Describes a decoration stuck on the made-up cake, with the dye it was given where not its own, and where. */
export interface Decoration extends Placed<CakeThingId, CakeDye>, CakeSpot {}

/** Describes the made-up cake: its flavor, which is no slot's, a thing in each slot that holds one, its stand always, and its decorations, in the order they stuck. */
export interface Cake {
  readonly flavor: "vanilla" | "lemon";
  readonly topper?: OnCake;
  readonly ribbon?: OnCake;
  readonly stand: OnCake;
  readonly decorations: readonly Decoration[];
}

/** The plain made-up cake: vanilla, on a plate, with nothing else on it. */
export const PLAIN_CAKE: Cake = {
  flavor: "vanilla",
  stand: { id: "plate" },
  decorations: [],
};
