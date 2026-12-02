// The slots of a look, each a part of it the dressing room's shelves change:
// its fur, the things it wears, its clingers, its seat and its backdrop.

/** Every slot of a look, in the order the dressing room's shelves take them. */
export const SLOT_IDS = [
  "fur",
  "face",
  "hat",
  "glasses",
  "neck",
  "clingers",
  "seat",
  "backdrop",
] as const satisfies readonly string[];

/** A slot of a look, such as "hat". */
export type SlotId = (typeof SLOT_IDS)[number];

/** The slots that hold one worn thing each, in the order a look lists them. */
export const WORN_SLOTS = [
  "hat",
  "glasses",
  "neck",
  "face",
  "seat",
] as const satisfies readonly SlotId[];

/** A slot that holds one worn thing, such as "neck". */
export type WornSlot = (typeof WORN_SLOTS)[number];

/** A slot a thing of the wardrobe is worn in: one that holds one thing, or the clingers. */
export type ThingSlot = WornSlot | "clingers";
