// What one tap did to a room: the decor it leads to, and what the tap did
// as the game's `Change` says it, but for the room, which the game knows,
// and what it did to a guest's wishes, which the game works out from the
// decor before and after.

import type { Change } from "../game/change";
import type { Decor } from "./decor";

/** The kinds of change a tap makes to a room. */
type DecorKind = "place" | "tint" | "decor" | "answer";

/** Describes each kind of a change without its room or what it did to a guest's wishes. */
type Unroomed<C> = C extends unknown ? Omit<C, "room" | "wishes"> : never;

/** Describes what a tap did to a room, as `Change` says it but for the room and a guest's wishes: a spot's thing put in, taken out or dyed, the whole room changed at once, or a thing answering. */
export type DecorChange = Unroomed<
  Extract<Change, { readonly kind: DecorKind }>
>;

/** Describes a tap played on a room: the decor it leads to and what it did. */
export interface Redecorated {
  readonly decor: Decor;
  readonly change: DecorChange;
}

/** Describes a thing in a room answering a tap: the decor it leads to, its lamp switched where it has one, and the answer. */
export interface Answering extends Redecorated {
  readonly change: Extract<DecorChange, { readonly kind: "answer" }>;
}
