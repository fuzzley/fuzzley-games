// What a request's wish asks of a look: each of the 31 kinds of a look's
// wish, a function of the look, the look the visitor arrived in and the look
// in its photo. A secret wish is judged by the wish it keeps, as a plain one is.

import { dyeOf } from "@fz/dress-up/rules/slots";
import { type Wishes, eachWish } from "@fz/dress-up/rules/wishes";
import { BACKDROPS, isBackdropId } from "../catalog/backdrops";
import type { DyeId } from "../catalog/dyes";
import { WORN_SLOTS, type WornSlot } from "../catalog/slots";
import type { StyleId } from "../catalog/styles";
import { WARDROBE } from "../catalog/wardrobe";
import type { Look } from "../look/look";
import type { RequestVisit } from "../visits/visit";
import { type ThingShown, dyesShown, thingsWorn } from "./look_things";
import type { LookWish, VisitWish } from "./wishes";

/** Describes the visitor a look's wishes are judged for: the look it arrived in, and the look in its photo. */
export interface Visitor {
  readonly arrived: Look;
  readonly photo: Look;
}

/** The slots whose things a wish to copy a photo asks for. */
export const COPIED_SLOTS = [
  "hat",
  "glasses",
  "neck",
] as const satisfies readonly WornSlot[];

/**
 * Returns the visitor a request's wishes are judged for: the look it
 * arrived in, and its photo's, or that look where it brings no photo.
 *
 * The look it arrived in is the one the game kept as the visit began, not
 * the request's own, so a game taken up after the request's file has
 * changed judges against the look the player saw arrive.
 */
export function visitorOf(
  { photo }: Pick<RequestVisit, "photo">,
  arrived: Look,
): Visitor {
  return { arrived, photo: photo ?? arrived };
}

/** Returns how many of the things a look wears have a style. */
export function styledCount(
  things: readonly ThingShown[],
  style: StyleId,
): number {
  return things.filter(({ styles }) => styles.includes(style)).length;
}

/** Returns how many of the things a look wears show a dye. */
export function dyedCount(things: readonly ThingShown[], dye: DyeId): number {
  return things.filter((thing) => thing.dye === dye).length;
}

/** Returns how many different dyes things show. */
export function dyeCount(things: readonly ThingShown[]): number {
  return new Set(things.map(({ dye }) => dye)).size;
}

/** Returns whether a look stands on a backdrop of a style, which a room of the house is not. */
function standsOn(look: Look, style: StyleId): boolean {
  if (!isBackdropId(look.backdrop)) return false;
  const styles: readonly StyleId[] = BACKDROPS[look.backdrop].styles;
  return styles.includes(style);
}

/** Returns whether a look's thing in a slot shows the fur's dye. */
function matchesFur(look: Look, slot: WornSlot): boolean {
  const thing = look[slot];
  return thing !== undefined && dyeOf(thing, WARDROBE) === look.dye;
}

/** Returns whether a look wears nothing the look its visitor arrived in wore. */
function dropsAll(things: readonly ThingShown[], arrived: Look): boolean {
  const before = thingsWorn(arrived);
  return things.every(({ id }) => !before.some((thing) => thing.id === id));
}

/** Returns whether a look holds another thing in a slot than the look its visitor arrived in held there, or the visitor held nothing there to change. */
export function isNewIn(look: Look, arrived: Look, slot: WornSlot): boolean {
  const before = arrived[slot];
  const now = look[slot];
  return before === undefined || (now !== undefined && now.id !== before.id);
}

/**
 * Returns whether a look grants a wish, for a visitor.
 *
 * @param things What the look wears, as `thingsWorn()` gives it, where the
 *   caller has it already.
 */
export function lookGrants(
  wish: LookWish,
  look: Look,
  { arrived, photo }: Visitor,
  things: readonly ThingShown[] = thingsWorn(look),
): boolean {
  switch (wish.kind) {
    case "slot":
      return look[wish.slot] !== undefined;
    case "bare":
      return wish.slots.every((slot) => look[slot] === undefined);
    case "item":
      return things.some(({ id }) => id === wish.id);
    case "style":
      return styledCount(things, wish.style) >= wish.count;
    case "both":
      return things.some(
        ({ styles }) =>
          styles.includes(wish.styles[0]) && styles.includes(wish.styles[1]),
      );
    case "notStyle":
      return styledCount(things, wish.style) === 0;
    case "only":
      return (
        things.length > 0 && styledCount(things, wish.style) === things.length
      );
    case "place":
      return standsOn(look, wish.style);
    case "clingers":
      return look.clingers.length >= wish.count;
    case "furDye":
      return look.dye === wish.dye;
    case "wornDye":
      return dyedCount(things, wish.dye) >= wish.count;
    case "notDye":
      return !dyesShown(look).includes(wish.dye);
    case "match":
      return matchesFur(look, wish.slot);
    case "matchFur":
      return (
        things.length >= wish.count &&
        things.every(({ dye }) => dye === look.dye)
      );
    case "allSame":
      return things.length >= wish.count && dyeCount(things) <= 1;
    case "rainbow":
      return things.length >= wish.count && dyeCount(things) === things.length;
    case "charge":
      return look.charge === wish.is;
    case "notCharge":
      return look.charge !== wish.is;
    case "pattern":
      return wish.id === undefined
        ? look.pattern !== "plain"
        : look.pattern === wish.id;
    case "newCut":
      return look.cut !== arrived.cut;
    case "newDye":
      return look.dye !== arrived.dye;
    case "newFur":
      return (
        look.cut !== arrived.cut &&
        look.dye !== arrived.dye &&
        look.charge !== arrived.charge
      );
    case "dropped":
      return dropsAll(things, arrived);
    case "allNew":
      return WORN_SLOTS.every((slot) => isNewIn(look, arrived, slot));
    case "newPlace":
      return look.backdrop !== arrived.backdrop;
    case "atMost":
      return things.length <= wish.count;
    case "atLeast":
      return things.length >= wish.count;
    case "full":
      return (
        WORN_SLOTS.every((slot) => look[slot] !== undefined) &&
        look.clingers.length > 0
      );
    case "copyThings":
      return COPIED_SLOTS.every((slot) => look[slot]?.id === photo[slot]?.id);
    case "copyFur":
      return look.cut === photo.cut && look.dye === photo.dye;
    case "copyPlace":
      return look.backdrop === photo.backdrop;
  }
}

/** Returns which of a request's 3 wishes a look grants, in their order, for a visitor, a secret one by the wish it keeps. */
export function lookGranted(
  wishes: Wishes<VisitWish<LookWish>>,
  look: Look,
  visitor: Visitor,
): Wishes<boolean> {
  const things = thingsWorn(look);
  return eachWish(wishes, ({ wish }) =>
    lookGrants(wish, look, visitor, things),
  );
}
