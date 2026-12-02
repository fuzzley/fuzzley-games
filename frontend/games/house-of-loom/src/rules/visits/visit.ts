// A visit: a request, a fuzzball who comes to be dressed, or a guest, who
// comes to stay in a room done up its way. Each is read from the design's
// JSON as the file writes it, and tagged by the reader with its kind.

import { type NumberedLevel, levelsOf } from "@fz/core/levels";
import type { Wishes } from "@fz/dress-up/rules/wishes";
import type { BackdropId } from "../catalog/backdrops";
import type { CutId } from "../catalog/cuts";
import type { PatternId } from "../catalog/patterns";
import type { RoomThingId } from "../catalog/room_things";
import type { WornSlot } from "../catalog/slots";
import type { ThingId } from "../catalog/wardrobe";
import type { LookWish, RoomWish, VisitWish } from "../judge/wishes";
import type { Look } from "../look/look";

/** Describes the gift a visit leaves the first time it gives a star: a thing worn, a cut, a pattern, a backdrop or a room thing, with its name. */
export type Gift =
  | { readonly kind: "item"; readonly id: ThingId; readonly name: string }
  | { readonly kind: "cut"; readonly id: CutId; readonly name: string }
  | { readonly kind: "pattern"; readonly id: PatternId; readonly name: string }
  | {
      readonly kind: "backdrop";
      readonly id: BackdropId;
      readonly name: string;
    }
  | { readonly kind: "room"; readonly id: RoomThingId; readonly name: string };

/** A part of a look a request keeps as it is: a slot that holds one thing, or its fur. */
export type Kept = WornSlot | "fur";

/** Describes what every visit has: its number in its list, its id, its name, what it says as it arrives, the look it arrives in, its 3 wishes, its gift and what it says as it leaves it. */
interface VisitOf<W, G extends Gift> {
  readonly number: number;
  readonly id: string;
  readonly name: string;
  readonly says: string;
  readonly arrives: Look;
  readonly wishes: Wishes<VisitWish<W>>;
  readonly gift: G;
  readonly thanks: string;
}

/** Describes a request, as a set's JSON writes it: a fuzzball who comes to be dressed. */
export interface RequestVisit extends VisitOf<
  LookWish,
  Exclude<Gift, { readonly kind: "room" }>
> {
  /** The parts of its look it won't have changed, where it keeps any. */
  readonly keeps?: readonly Kept[];
  /** The look in the photo it brings, where it brings one. */
  readonly photo?: Look;
}

/** Describes a guest, as `guests.json` writes it: a fuzzball who comes to stay in the guest room. */
export type GuestVisit = VisitOf<
  RoomWish,
  Extract<Gift, { readonly kind: "room" }>
>;

/** Describes a visit, a request or a guest, tagged with its kind. */
export type Visit =
  | (RequestVisit & { readonly kind: "request" })
  | (GuestVisit & { readonly kind: "guest" });

/** Describes a visit of one kind, tagged with it, such as a request. */
export type VisitOfKind<K extends Visit["kind"]> = Extract<
  Visit,
  { readonly kind: K }
>;

/**
 * A visit named by its kind and its id, as `request:<id>` or `guest:<id>`:
 * what a game keeps of a visit, so a visit's words, wishes and gift are
 * always those its file has now.
 */
export type VisitKey = `${Visit["kind"]}:${string}`;

/** Returns the key a game keeps a visit by. */
export function keyOf(visit: Visit): VisitKey {
  return `${visit.kind}:${visit.id}`;
}

/** Returns the kind of visit a key names: a request, or a guest. */
export function kindOfKey(key: VisitKey): Visit["kind"] {
  return key.startsWith("guest:") ? "guest" : "request";
}

/** Returns the visits of sets, numbered from 1 through the sets in their order by `@fz/core/levels`' `levelsOf()`, each beside the set it is in, as handed. */
export function numberedIn<S, V>(
  sets: readonly S[],
  visitsOf: (set: S) => readonly V[],
): NumberedLevel<S, V>[] {
  return levelsOf(sets.map((set) => ({ set, levels: visitsOf(set) }))).map(
    ({ number, set: { set }, data }) => ({ number, set, data }),
  );
}
