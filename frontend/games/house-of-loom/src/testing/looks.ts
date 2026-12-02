// Looks written short, as the design's requests write a fuzzball arriving,
// so a spec reads as the design does.

import { itemAt } from "@fz/core/records";
import type { WornSlot } from "../rules/catalog/slots";
import type { ThingId } from "../rules/catalog/wardrobe";
import {
  BARE,
  CLING_SPOTS,
  type Clung,
  type Look,
  type Worn,
} from "../rules/look/look";

/** Describes a thing worn written short: its id, or the thing whole where it is dyed. */
export type ShortWorn = ThingId | Worn;

/** Describes a look written short: only what differs from the plain fuzzball, a thing worn by its id where it isn't dyed, and its clingers in the order they stuck. */
export type ShortLook = Partial<Omit<Look, WornSlot | "clingers">> &
  Partial<Readonly<Record<WornSlot, ShortWorn>>> & {
    readonly clingers?: readonly ShortWorn[];
  };

/** Returns a thing worn written short in full. */
function wornOf(thing: ShortWorn): Worn {
  return typeof thing === "string" ? { id: thing } : thing;
}

/** Returns a clinger written short in full, stuck in the place in the fur that its place in the look fills. */
function clungOf(thing: ShortWorn, place: number): Clung {
  return { ...wornOf(thing), ...itemAt(CLING_SPOTS, place) };
}

/**
 * Returns a look written short in full, as the design's lookOf() writes a
 * fuzzball arriving: the plain fuzzball, with what the short look names,
 * each clinger stuck in the next of the fur's places.
 *
 * @throws {RangeError} Where it names more clingers than the fur has places.
 */
export function lookOf(short: ShortLook): Look {
  const { hat, glasses, neck, face, seat, clingers = [], ...fur } = short;
  return {
    ...BARE,
    ...fur,
    ...(hat === undefined ? {} : { hat: wornOf(hat) }),
    ...(glasses === undefined ? {} : { glasses: wornOf(glasses) }),
    ...(neck === undefined ? {} : { neck: wornOf(neck) }),
    ...(face === undefined ? {} : { face: wornOf(face) }),
    ...(seat === undefined ? {} : { seat: wornOf(seat) }),
    clingers: clingers.map(clungOf),
  };
}
