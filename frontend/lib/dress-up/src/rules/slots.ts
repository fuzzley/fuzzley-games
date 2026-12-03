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

/** Describes a catalog as the rules read it: each thing's slot and the dye it comes in, by its id. */
export type Catalog<
  T extends string,
  S extends string,
  D extends string,
> = Readonly<Record<T, Pick<ThingOf<T, S, D>, "slot" | "dye">>>;

/**
 * Describes a dressable as its slots' rules read it: the thing each slot
 * holds, where it holds one.
 *
 * A game's own record of what it dresses, such as a look, extends it with
 * what is no slot's, which the rules leave as it is.
 */
export type Dressable<S extends string, P> = Partial<Readonly<Record<S, P>>>;

/**
 * Describes, of each slot of a dressable, whether it must always hold
 * something, as `SlotRules` does, held to the dressable's type: a slot the
 * type requires must, so no rule can leave bare a slot it can't lack.
 *
 * Rules written `as const satisfies SlotRules<S>` keep each `must` they
 * set to true, as this asks.
 */
export type SlotRulesOf<L, S extends keyof L & string> = {
  readonly [K in S]: {
    readonly must: undefined extends L[K] ? boolean : true;
  };
};

/** Describes a slot's thing put in, swapped or taken out: the dressable it leads to, and what the slot held and holds. */
export interface SlotChanged<L, P> {
  readonly dressable: L;
  readonly was: P | undefined;
  readonly is: P | undefined;
}

/** Describes a slot's thing dyed: the dressable it leads to, and the dye the thing showed and shows. */
export interface SlotDyed<L, D> {
  readonly dressable: L;
  readonly was: D;
  readonly is: D;
}

/**
 * Returns a dressable with a thing tapped on a slot's shelf: put in the
 * slot in place of what it held, or taken out where the slot holds it
 * already, whatever its dye, as `clearSlot()` takes it, or null where
 * taking it out would leave bare a slot that must hold something.
 *
 * The thing goes in as it is handed, which is its own dye where it names
 * none.
 */
export function tapThing<
  S extends string,
  L extends Dressable<S, Placed<string, string>>,
>(
  dressable: L,
  slot: S,
  thing: NonNullable<L[S]>,
  rules: SlotRulesOf<L, S>,
): SlotChanged<L, L[S]> | null {
  const was = dressable[slot];
  if (was?.id === thing.id) return clearSlot(dressable, slot, rules);
  return { dressable: { ...dressable, [slot]: thing }, was, is: thing };
}

/**
 * Returns a dressable with a slot's thing taken out, as the slot's Nothing
 * does, or null where the slot holds nothing or must hold something.
 */
export function clearSlot<
  S extends string,
  L extends Dressable<S, Placed<string, string>>,
>(
  dressable: L,
  slot: S,
  rules: SlotRulesOf<L, S>,
): SlotChanged<L, L[S]> | null {
  const was = dressable[slot];
  if (was === undefined || rules[slot].must) return null;
  const { [slot]: _taken, ...rest } = dressable;
  // The rest types as Omit<L, S>. It is still an L, since the rules, held to
  // L's type, let no slot be bare that L requires.
  return { dressable: rest as L, was, is: undefined };
}

/** Returns the dye a thing put in a slot shows: the one it was given, or else the one it comes in. */
export function dyeOf<T extends string, D extends string>(
  placed: Placed<T, D>,
  catalog: Catalog<T, string, D>,
): D {
  return placed.dye ?? catalog[placed.id].dye;
}

/** Returns the dye a thing's tile shows it in: the one it was given where it is the thing placed in its slot, or else the one it comes in. */
export function dyeShown<T extends string, D extends string>(
  id: T,
  placed: Placed<T, D> | undefined,
  catalog: Catalog<T, string, D>,
): D {
  return placed?.id === id ? dyeOf(placed, catalog) : catalog[id].dye;
}

/**
 * Returns a thing put in a slot given a dye, the dye it keeps left out where
 * that is the one it comes in, as `Placed` says, and the rest of it as it
 * was.
 *
 * A game's thing leaves its dye optional, as `Placed` does, or a thing
 * dyed back its own would lack a dye its type requires; so too for
 * `dyeSlot()` and `@fz/dress-up/rules/spots`' `dyeLast()`, which dye with it.
 */
export function withDye<
  T extends string,
  D extends string,
  P extends Placed<T, D>,
>(placed: P, dye: D, catalog: Catalog<T, string, D>): P {
  if (dye !== catalog[placed.id].dye) return { ...placed, dye };
  const { dye: _given, ...rest } = placed;
  // The rest types as Omit<P, "dye">. It is still a P while P leaves its dye
  // optional, as the doc comment asks.
  return rest as P;
}

/**
 * Returns a dressable with a slot's thing given a dye, as `withDye()` gives
 * it, or null where the slot holds nothing or its thing shows that dye
 * already.
 */
export function dyeSlot<
  S extends string,
  T extends string,
  D extends string,
  L extends Dressable<S, Placed<T, D>>,
>(
  dressable: L,
  slot: S,
  dye: D,
  catalog: Catalog<T, string, D>,
): SlotDyed<L, D> | null {
  const placed = dressable[slot];
  if (placed === undefined) return null;
  const was = dyeOf(placed, catalog);
  if (was === dye) return null;
  const is = withDye(placed, dye, catalog);
  return { dressable: { ...dressable, [slot]: is }, was, is: dye };
}
