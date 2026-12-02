// What a visitor wishes for, in the shape the design's JSON writes it: a
// look's wish, a union by its kind, and a room's, a union by what it asks,
// each kept with the words its chip reads and, where it is secret, its hint.

import type { Charge } from "../catalog/charges";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import type { RoomThingId } from "../catalog/room_things";
import type { WornSlot } from "../catalog/slots";
import type { SpotId } from "../catalog/spots";
import type { StyleId } from "../catalog/styles";
import type { ThingId } from "../catalog/wardrobe";

/** Describes what a visitor wishes a look to be. */
export type LookWish =
  /** Something worn in a slot. */
  | { readonly kind: "slot"; readonly slot: WornSlot }
  /** Nothing worn in each of the slots. */
  | { readonly kind: "bare"; readonly slots: readonly WornSlot[] }
  /** One thing, worn or stuck in the fur, with the words its chip reads. */
  | { readonly kind: "item"; readonly id: ThingId; readonly words: string }
  /** At least a count of things of a style. */
  | { readonly kind: "style"; readonly style: StyleId; readonly count: number }
  /** One thing of 2 styles at once. */
  | { readonly kind: "both"; readonly styles: readonly [StyleId, StyleId] }
  /** Nothing of a style. */
  | { readonly kind: "notStyle"; readonly style: StyleId }
  /** Something worn, and nothing but things of a style. */
  | { readonly kind: "only"; readonly style: StyleId }
  /** A backdrop of a style. */
  | { readonly kind: "place"; readonly style: StyleId }
  /** At least a count of clingers. */
  | { readonly kind: "clingers"; readonly count: number }
  /** Fur of a dye. */
  | { readonly kind: "furDye"; readonly dye: DyeId }
  /** At least a count of things in a dye. */
  | { readonly kind: "wornDye"; readonly dye: DyeId; readonly count: number }
  /** Nothing in a dye: not the fur, its pattern or a thing. */
  | { readonly kind: "notDye"; readonly dye: DyeId }
  /** A thing in a slot, in the fur's dye. */
  | { readonly kind: "match"; readonly slot: WornSlot }
  /** At least a count of things, every one in the fur's dye. */
  | { readonly kind: "matchFur"; readonly count: number }
  /** At least a count of things, all in one dye. */
  | { readonly kind: "allSame"; readonly count: number }
  /** At least a count of things, each in a dye of its own. */
  | { readonly kind: "rainbow"; readonly count: number }
  /** Fur at a charge. */
  | { readonly kind: "charge"; readonly is: Charge }
  /** Fur at any charge but one. */
  | { readonly kind: "notCharge"; readonly is: Charge }
  /** Fur in a pattern, or in any but Plain where it names none. */
  | { readonly kind: "pattern"; readonly id?: PatternId }
  /** A cut other than the one it arrived in. */
  | { readonly kind: "newCut" }
  /** Fur of a dye other than the one it arrived in. */
  | { readonly kind: "newDye" }
  /** A cut, a dye and a charge each other than it arrived in. */
  | { readonly kind: "newFur" }
  /** Nothing it arrived in still worn. */
  | { readonly kind: "dropped" }
  /** Something else in every slot it arrived with something in. */
  | { readonly kind: "allNew" }
  /** A backdrop other than the one it arrived on. */
  | { readonly kind: "newPlace" }
  /** At most a count of things. */
  | { readonly kind: "atMost"; readonly count: number }
  /** At least a count of things. */
  | { readonly kind: "atLeast"; readonly count: number }
  /** Something in every slot, and a clinger. */
  | { readonly kind: "full" }
  /** The hat, glasses and neck its photo wears. */
  | { readonly kind: "copyThings" }
  /** The cut and dye of its photo's fur. */
  | { readonly kind: "copyFur" }
  /** The backdrop of its photo. */
  | { readonly kind: "copyPlace" };

/** Every kind of a look's wish, in the order the sketch lists them. */
export const LOOK_WISH_KINDS = [
  "slot",
  "bare",
  "item",
  "style",
  "both",
  "notStyle",
  "only",
  "place",
  "clingers",
  "furDye",
  "wornDye",
  "notDye",
  "match",
  "matchFur",
  "allSame",
  "rainbow",
  "charge",
  "notCharge",
  "pattern",
  "newCut",
  "newDye",
  "newFur",
  "dropped",
  "allNew",
  "newPlace",
  "atMost",
  "atLeast",
  "full",
  "copyThings",
  "copyFur",
  "copyPlace",
] as const satisfies readonly LookWish["kind"][];

/** Describes what a guest wishes its room to be. */
export type RoomWish =
  /** Something in a spot. */
  | { readonly ask: "spot"; readonly spot: SpotId }
  /** Nothing in a spot. */
  | { readonly ask: "bare"; readonly spot: SpotId }
  /** One room thing. */
  | { readonly ask: "thing"; readonly id: RoomThingId }
  /** At least a count of things of a style. */
  | { readonly ask: "style"; readonly style: StyleId; readonly count: number }
  /** Nothing of a style. */
  | { readonly ask: "noStyle"; readonly style: StyleId }
  /** At least a count of things in a dye. */
  | { readonly ask: "dye"; readonly dye: DyeId; readonly count: number }
  /** The things of 2 spots in one dye. */
  | { readonly ask: "sameDye"; readonly spots: readonly [SpotId, SpotId] }
  /** Something in every spot that may be left bare. */
  | { readonly ask: "full" };

/** Everything a room's wish asks, in the order the sketch lists them. */
export const ROOM_WISH_ASKS = [
  "spot",
  "bare",
  "thing",
  "style",
  "noStyle",
  "dye",
  "sameDye",
  "full",
] as const satisfies readonly RoomWish["ask"][];

/** Describes a wish as a visit makes it: what it asks, and the words its chip reads. */
export interface PlainWish<W> {
  readonly words: string;
  readonly wish: W;
}

/** Describes a secret wish, whose chip shows a hint until it is granted. */
export interface SecretWish<W> extends PlainWish<W> {
  readonly secret: true;
  readonly hint: string;
}

/** Describes a wish as a visit makes it, plain or secret. */
export type VisitWish<W> = PlainWish<W> | SecretWish<W>;
