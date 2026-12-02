// What one tap did to a look: the look it leads to, and what the tap did
// as the game's `Change` says it, but for what it did to a visit's
// wishes, which the game works out from the look before and after.

import type { Change, Refusal } from "../game/change";
import type { Look } from "./look";

/** The kinds of change a tap makes to a look. */
type LookKind =
  | "wear"
  | "cling"
  | "shake"
  | "dye"
  | "cut"
  | "pattern"
  | "charge"
  | "backdrop"
  | "look";

/** Describes each kind of a change without what it did to a visit's wishes. */
type Unwished<C> = C extends unknown ? Omit<C, "wishes"> : never;

/** Describes what a tap did to a look, as `Change` says it but for a visit's wishes: a thing, a clinger, the fur, the backdrop or the whole look changed, or the tap refused. */
export type LookChange =
  | Unwished<Extract<Change, { readonly kind: LookKind }>>
  | Extract<Change, { readonly kind: "refused" }>;

/** Describes a tap played on a look: the look it leads to, the look as it was where the tap was refused, and what it did. */
export interface Restyled {
  readonly look: Look;
  readonly change: LookChange;
}

/** Returns a tap on a look refused, the look as it was. */
export function refused(look: Look, refusal: Refusal): Restyled {
  return { look, change: { kind: "refused", refusal } };
}
