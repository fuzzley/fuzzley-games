// What the wardrobe's shelves do to the things a look wears: a thing put
// on, swapped or taken off, a slot emptied, a clinger stuck in the next
// place or every one of its kind taken off, every clinger shaken off, and
// a swatch's dye on what the open shelf has on. Each is @fz/dress-up's
// rule over the wardrobe, but a swatch on the pattern's shelf, which is
// the fur's own.

import {
  type SlotChanged,
  type SlotRulesOf,
  clearSlot,
  dyeSlot,
  tapThing,
} from "@fz/dress-up/rules/slots";
import { dyeLast, shakeOff, tapSpots } from "@fz/dress-up/rules/spots";
import type { DyeId } from "../catalog/dyes";
import type { WornSlot } from "../catalog/slots";
import { type ThingId, WARDROBE } from "../catalog/wardrobe";
import type { Part } from "../game/game";
import { dyeSecond } from "./fur";
import { CLING_SPOTS, type Look, type Worn } from "./look";
import { type Restyled, refused } from "./restyled";

/** Which of a look's slots must always hold something: none, since a fuzzball may wear nothing. */
export const WORN_RULES = {
  hat: { must: false },
  glasses: { must: false },
  neck: { must: false },
  face: { must: false },
  seat: { must: false },
} as const satisfies SlotRulesOf<Look, WornSlot>;

/**
 * Returns a look with a thing's tile tapped: put on in its slot in place of
 * what the slot held, in its own dye, or taken off where it is worn, or,
 * for a clinger, stuck in the fur or taken off with every one of its kind,
 * or null where the tap changes nothing.
 *
 * A clinger's tile tapped while every place in the fur is filled is
 * refused.
 */
export function wear(look: Look, id: ThingId): Restyled | null {
  const { slot } = WARDROBE[id];
  if (slot === "clingers") return cling(look, id);
  return slotChange(slot, tapThing(look, slot, { id }, WORN_RULES));
}

/** Returns a look with a slot's thing taken off, as its shelf's Nothing does, or null where the slot holds nothing. */
export function takeOff(look: Look, slot: WornSlot): Restyled | null {
  return slotChange(slot, clearSlot(look, slot, WORN_RULES));
}

/** Returns a look with every clinger shaken off, or null where it has none. */
export function shakeOffAll(look: Look): Restyled | null {
  const shaken = shakeOff(look.clingers);
  if (shaken === null) return null;
  return {
    look: { ...look, clingers: shaken.things },
    change: { kind: "shake", clingers: shaken.off },
  };
}

/**
 * Returns a look with a swatch's dye on what the open shelf has on: the
 * thing worn in its slot, the clinger stuck last, or the pattern's second
 * dye, or null where the shelf has nothing on, shows that dye already or
 * dyes nothing.
 */
export function swatch(look: Look, part: Part, dye: DyeId): Restyled | null {
  switch (part) {
    case "hat":
    case "glasses":
    case "neck":
    case "face":
    case "seat": {
      const dyed = dyeSlot(look, part, dye, WARDROBE);
      if (dyed === null) return null;
      return {
        look: dyed.dressable,
        change: { kind: "dye", part, was: dyed.was, is: dyed.is },
      };
    }
    case "clingers": {
      const dyed = dyeLast(look.clingers, dye, WARDROBE);
      if (dyed === null) return null;
      return {
        look: { ...look, clingers: dyed.things },
        change: { kind: "dye", part, was: dyed.was, is: dyed.is },
      };
    }
    case "pattern":
      return dyeSecond(look, dye);
    case "cut":
    case "dye":
    case "charge":
    case "backdrop":
      return null;
  }
}

/** Returns a slot's thing put on, swapped or taken off as a look's change, or null where the slot was left as it was. */
function slotChange(
  slot: WornSlot,
  changed: SlotChanged<Look, Worn | undefined> | null,
): Restyled | null {
  if (changed === null) return null;
  const { dressable, was, is } = changed;
  return { look: dressable, change: { kind: "wear", slot, was, is } };
}

/** Returns a look with a clinger's tile tapped: stuck in the first place free, or taken off with every one of its kind, or refused where no place is free. */
function cling(look: Look, id: ThingId): Restyled {
  const tapped = tapSpots(look.clingers, id, CLING_SPOTS);
  if (tapped === null) return refused(look, { why: "clingersFull" });
  const { thing, things, on } = tapped;
  // A tap takes off every one of its kind; tapSpots() names the first.
  const alike = on ? [] : look.clingers.filter((clung) => clung.id === id);
  return {
    look: { ...look, clingers: things },
    change: { kind: "cling", clingers: [thing, ...alike.slice(1)], on },
  };
}
