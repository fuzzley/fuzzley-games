// A dressable's slots: a thing of the catalog they are filled from, a thing
// put in one, and which must always hold one. Each is generic over the
// game's own ids, so the library knows nothing of what is worn or where.

/** Describes a thing of a catalog: its id, its name, the slot it goes in and the dye it comes in. */
export interface ThingOf<T extends string, S extends string, D extends string> {
  readonly id: T;
  /** The word a player reads on its tile. */
  readonly name: string;
  readonly slot: S;
  readonly dye: D;
}

/**
 * Describes a thing put in a slot, with the dye it was given where that is
 * not the one it comes in.
 *
 * A game extends it with what it keeps of a thing of its own, such as a
 * room thing's light.
 */
export interface Placed<T extends string, D extends string> {
  readonly id: T;
  readonly dye?: D;
}

/** Describes, of each slot, whether it must always hold something, as a room's walls must. */
export type SlotRules<S extends string> = Readonly<
  Record<S, { readonly must: boolean }>
>;
