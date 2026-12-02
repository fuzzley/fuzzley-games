// A slot of many: up to as many things as it has places, each sticking in
// a fixed place, the first free one in the places' order. A tap puts a
// kind in once and takes every one of its kind out, since Surprise me may
// stick a kind more than once. Each is generic over the game's own things
// and places, so the library knows nothing of what sticks or where.

import { type Catalog, type Placed, dyeOf, withDye } from "./slots";

/**
 * Describes the place a thing of a slot of many sticks in: the fields it
 * carries beside those `Placed` names.
 *
 * A thing fills a place where each of the place's fields is the thing's
 * too, so a game's thing in a place carries no field of its own that it
 * must have.
 */
export type PlaceOf<X extends Placed<string, string>> = Omit<
  X,
  keyof Placed<string, string>
>;

/** Describes a thing tapped on a slot of many's shelf: the things it leads to, the things put in or taken out, and which. */
export interface SpotsTapped<X> {
  readonly things: readonly X[];
  /** The thing put in, or every one of its kind taken out, in the order they went in. */
  readonly moved: readonly [X, ...X[]];
  /** Whether the thing went in, rather than came out. */
  readonly on: boolean;
}

/** Describes the thing that went in last given a dye: the things it leads to, and the dye that thing showed and shows. */
export interface SpotsDyed<X, D> {
  readonly things: readonly X[];
  readonly was: D;
  readonly is: D;
}

/** Describes every thing of a slot of many shaken off: the things it leads to, none, and those that came off. */
export interface ShakenOff<X> {
  readonly things: readonly X[];
  readonly off: readonly X[];
}

/**
 * Returns a slot of many's things with a thing tapped on its shelf: taken
 * out where it is in already, with every other of its kind, or else put in,
 * in its own dye, in the first of the places that no thing fills, or null
 * where every place is filled.
 */
export function tapSpots<X extends Placed<string, string>>(
  things: readonly X[],
  id: X["id"],
  // A thing whose type requires a dye can't go in its own, so its places
  // are refused.
  places: undefined extends X["dye"] ? readonly PlaceOf<X>[] : never,
): SpotsTapped<X> | null {
  const [taken, ...more] = things.filter((thing) => thing.id === id);
  if (taken !== undefined) {
    return {
      things: things.filter((thing) => thing.id !== id),
      moved: [taken, ...more],
      on: false,
    };
  }
  const fields = things.map(fieldsOf);
  const place = places.find(
    (free) => !fields.some((filled) => fills(filled, free)),
  );
  if (place === undefined) return null;
  // A thing in its own dye in a place is its id beside its place's fields:
  // all an X must have, since PlaceOf<X> holds the rest of it and the
  // places' type refuses an X that must have a dye.
  const thing = { id, ...place } as X;
  return { things: [...things, thing], moved: [thing], on: true };
}

/**
 * Returns a slot of many's things with the thing that went in last given a
 * dye, as `withDye()` gives it, or null where there is none or it shows
 * that dye already.
 */
export function dyeLast<X extends Placed<string, string>>(
  things: readonly X[],
  dye: NonNullable<X["dye"]>,
  catalog: Catalog<X["id"], string, NonNullable<X["dye"]>>,
): SpotsDyed<X, NonNullable<X["dye"]>> | null {
  const last = things.at(-1);
  if (last === undefined) return null;
  const was = dyeOf(last, catalog);
  if (was === dye) return null;
  return {
    things: [...things.slice(0, -1), withDye(last, dye, catalog)],
    was,
    is: dye,
  };
}

/** Returns a slot of many's things with every one shaken off, or null where it has none. */
export function shakeOff<X>(things: readonly X[]): ShakenOff<X> | null {
  if (things.length === 0) return null;
  return { things: [], off: things };
}

/** Returns a thing's fields, by name. */
function fieldsOf(thing: object): ReadonlyMap<string, unknown> {
  return new Map<string, unknown>(Object.entries(thing));
}

/** Returns whether a thing, by its fields, fills a place: whether each of the place's fields is the thing's too. */
function fills(fields: ReadonlyMap<string, unknown>, place: object): boolean {
  return Object.entries(place).every(
    ([field, value]) => fields.get(field) === value,
  );
}
