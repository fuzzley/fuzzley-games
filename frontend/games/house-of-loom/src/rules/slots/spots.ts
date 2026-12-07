// A look's clingers: up to as many clingers as the fur has places, each
// sticking in a fixed place, the first free one in the places' order. A tap
// puts a kind in once and takes every one of its kind out, since Surprise me
// may stick a kind more than once.

import type { DyeId } from "../catalog/dyes";
import { type ThingId, WARDROBE } from "../catalog/wardrobe";
import type { ClingSpot, Clung } from "../look/look";
import { dyeOf, withDye } from "./slots";

/** Describes a clinger tapped on its shelf: the clingers it leads to, those put in or taken out, and which. */
export interface SpotsTapped {
  readonly clingers: readonly Clung[];
  /** The clinger put in, or every one of its kind taken out, in the order they went in. */
  readonly moved: readonly [Clung, ...Clung[]];
  /** Whether the clinger went in, rather than came out. */
  readonly on: boolean;
}

/** Describes the clinger that went in last given a dye: the clingers it leads to, and the dye that clinger showed and shows. */
export interface SpotsDyed {
  readonly clingers: readonly Clung[];
  readonly was: DyeId;
  readonly is: DyeId;
}

/** Describes every clinger shaken off: the clingers it leads to, none, and those that came off. */
export interface ShakenOff {
  readonly clingers: readonly Clung[];
  readonly off: readonly Clung[];
}

/**
 * Returns the clingers with one tapped on the shelf: taken out where it is
 * in already, with every other of its kind, or else put in, in its own dye,
 * in the first of the places that no clinger fills, or null where every
 * place is filled.
 */
export function tapSpots(
  clingers: readonly Clung[],
  id: ThingId,
  places: readonly ClingSpot[],
): SpotsTapped | null {
  const [taken, ...more] = clingers.filter((clinger) => clinger.id === id);
  if (taken !== undefined) {
    return {
      clingers: clingers.filter((clinger) => clinger.id !== id),
      moved: [taken, ...more],
      on: false,
    };
  }
  const place = places.find(
    (free) => !clingers.some((filled) => atSpot(filled, free)),
  );
  if (place === undefined) return null;
  const clinger: Clung = { id, ...place };
  return { clingers: [...clingers, clinger], moved: [clinger], on: true };
}

/**
 * Returns the clingers with the one that went in last given a dye, as
 * `withDye()` gives it, or null where there is none or it shows that dye
 * already.
 */
export function dyeLast(
  clingers: readonly Clung[],
  dye: DyeId,
): SpotsDyed | null {
  const last = clingers.at(-1);
  if (last === undefined) return null;
  const was = dyeOf(last, WARDROBE);
  if (was === dye) return null;
  return {
    clingers: [...clingers.slice(0, -1), withDye(last, dye, WARDROBE)],
    was,
    is: dye,
  };
}

/** Returns the clingers with every one shaken off, or null where there are none. */
export function shakeOff(clingers: readonly Clung[]): ShakenOff | null {
  if (clingers.length === 0) return null;
  return { clingers: [], off: clingers };
}

/** Returns whether a clinger fills a place in the fur. */
function atSpot(clinger: Clung, place: ClingSpot): boolean {
  return (
    clinger.at === place.at &&
    clinger.out === place.out &&
    clinger.turn === place.turn
  );
}
