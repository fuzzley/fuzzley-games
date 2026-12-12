// Request beam search: canonical look key layout, one-change neighborhood
// generation, per-wish nearness scoring, and the search for the fewest
// changes from a request's arrival look to one that grants all 3 wishes.
// Tools load this through Vite via report_api.ts, so it is held as the
// rules are (eslint.config.js), to their fence.

import { itemAt } from "@fz/core/records";
import { CHARGE_LEVELS } from "../rules/catalog/charges";
import { DYE_IDS, type DyeId } from "../rules/catalog/dyes";
import { WORN_SLOTS, type WornSlot } from "../rules/catalog/slots";
import { WARDROBE } from "../rules/catalog/wardrobe";
import { judgeLook } from "../rules/judge/judge";
import { MOST_STARS, type Wishes } from "../rules/judge/judged";
import {
  type ThingShown,
  dyesShown,
  thingsWorn,
} from "../rules/judge/look_things";
import {
  COPIED_SLOTS,
  type Visitor,
  dyeCount,
  dyedCount,
  isNewIn,
  lookGrants,
  styledCount,
  visitorOf,
} from "../rules/judge/look_wishes";
import type { LookWish, VisitWish } from "../rules/judge/wishes";
import { CLING_SPOTS, type Look, type Worn } from "../rules/look/look";
import { dyeOf } from "../rules/slots/slots";
import { NO_KEEPS } from "../rules/visits/requests";
import type { Kept, RequestVisit } from "../rules/visits/visit";
import type { Wardrobe } from "./owned_at";

/** Describes how wide and how deep a search for the fewest changes looks: how many of the looks nearest all 3 wishes it keeps at each change, and how many changes it makes before it gives up. */
export interface SearchLimits {
  readonly width?: number;
  readonly depth?: number;
}

/** Describes a look a search found that grants all 3 wishes, and the changes it took from the look the fuzzball arrived in. */
export interface FoundLook {
  readonly changes: number;
  readonly look: Look;
}

/** How many of the looks nearest all 3 wishes the beam search keeps at each change. */
const SEARCH_WIDTH = 120;

/** How many changes the beam search makes before it gives up. */
const SEARCH_DEPTH = 22;

/** The most a wish not yet granted counts toward the look nearest it, so a look that grants it always counts more. */
const NEAR = 0.9;

/** What a wish for nothing but things of a style counts where nothing is worn. */
const NOTHING_WORN = 0.2;

/**
 * Returns a look with a thing in a slot, the slot keeping its place among
 * the look's keys where it held something, and coming last where it
 * didn't, via object spread.
 */
function wearing(look: Look, slot: WornSlot, worn: Worn): Look {
  return { ...look, [slot]: worn };
}

/** Returns a look with nothing in a slot. */
function without(look: Look, slot: WornSlot): Look {
  const { [slot]: _taken, ...rest } = look;
  return rest;
}

/**
 * Returns a look in canonical solver key order: its fur, its clingers and
 * its backdrop, then its pattern's second dye where it has one, then its
 * things in their slots' order.
 *
 * The search tells one look from another by its JSON, so the order of a
 * look's keys counts: two ways to a look that put on its things in another
 * order are two distinct keys to it.
 */
export function laidOut(look: Look): Look {
  const { cut, dye, pattern, second, charge, clingers, backdrop } = look;
  let laid: Look = {
    cut,
    dye,
    pattern,
    charge,
    clingers,
    backdrop,
    ...(second === undefined ? {} : { second }),
  };
  for (const slot of WORN_SLOTS) {
    const worn = look[slot];
    if (worn !== undefined) laid = wearing(laid, slot, worn);
  }
  return laid;
}

/**
 * Returns every look one change away from a look, in fixed order,
 * leaving alone what a request keeps: each slot's thing taken off, dyed
 * each other dye or swapped for another owned; a clinger stuck in the next
 * place in the fur, taken out or dyed; and, unless the request keeps the
 * fur, a cut, a dye, a second dye where the fur has a pattern, a pattern
 * and a charge; then a backdrop.
 *
 * A thing dyed is written with its dye, even where that is its own, and a
 * second dye even where it is Cotton white.
 */
export function oneChangeFrom(
  look: Look,
  wardrobe: Wardrobe,
  keeps: readonly Kept[],
): Look[] {
  const out: Look[] = [];
  for (const slot of WORN_SLOTS) {
    if (keeps.includes(slot)) continue;
    const worn = look[slot];
    if (worn !== undefined) {
      out.push(without(look, slot));
      const shown = dyeOf(worn, WARDROBE);
      for (const dye of DYE_IDS) {
        if (dye !== shown) out.push(wearing(look, slot, { id: worn.id, dye }));
      }
    }
    for (const id of wardrobe.things[slot]) {
      if (id !== worn?.id) out.push(wearing(look, slot, { id }));
    }
  }
  const { clingers } = look;
  if (clingers.length < CLING_SPOTS.length) {
    const spot = itemAt(CLING_SPOTS, clingers.length);
    for (const id of wardrobe.things.clingers) {
      out.push({ ...look, clingers: [...clingers, { id, ...spot }] });
    }
  }
  clingers.forEach((clinger, at) => {
    out.push({ ...look, clingers: clingers.filter((_, each) => each !== at) });
    const shown = dyeOf(clinger, WARDROBE);
    for (const dye of DYE_IDS) {
      if (dye !== shown) {
        out.push({
          ...look,
          clingers: clingers.map((one, each) =>
            each === at ? { ...one, dye } : one,
          ),
        });
      }
    }
  });
  if (!keeps.includes("fur")) {
    for (const cut of wardrobe.cuts) {
      if (cut !== look.cut) out.push({ ...look, cut });
    }
    for (const dye of DYE_IDS) {
      if (dye !== look.dye) out.push({ ...look, dye });
      if (look.pattern !== "plain" && dye !== look.second) {
        out.push({ ...look, second: dye });
      }
    }
    for (const pattern of wardrobe.patterns) {
      if (pattern !== look.pattern) out.push({ ...look, pattern });
    }
    for (const charge of CHARGE_LEVELS) {
      if (charge !== look.charge) out.push({ ...look, charge });
    }
  }
  for (const backdrop of wardrobe.backdrops) {
    if (backdrop !== look.backdrop) out.push({ ...look, backdrop });
  }
  return out;
}

/** Returns how near so many of what a wish counts are to the count it asks, up to {@link NEAR}. */
function share(have: number, need: number): number {
  return NEAR * Math.min(1, have / need);
}

/** Returns how many things show the dye that the most of them show, none for no things. */
function mostOfOneDye(things: readonly ThingShown[]): number {
  const counts = new Map<DyeId, number>();
  for (const { dye } of things) counts.set(dye, (counts.get(dye) ?? 0) + 1);
  return Math.max(0, ...counts.values());
}

/**
 * Returns how near a look is to granting a request's wish, from 0 to 1:
 * 1 where it grants it, and otherwise a share of {@link NEAR} for a wish
 * that counts things, so a search can tell progress toward it, or 0 for
 * one it can't.
 *
 * @param things What the look wears, as `thingsWorn()` gives it, where the
 *   caller has it already.
 */
export function lookNearness(
  { wish }: VisitWish<LookWish>,
  look: Look,
  visitor: Visitor,
  things: readonly ThingShown[] = thingsWorn(look),
): number {
  if (lookGrants(wish, look, visitor, things)) return 1;
  const { arrived, photo } = visitor;
  switch (wish.kind) {
    case "style":
      return share(styledCount(things, wish.style), wish.count);
    case "only": {
      const off = things.length - styledCount(things, wish.style);
      return things.length > 0 ? NEAR / (1 + off) : NOTHING_WORN;
    }
    case "notStyle":
      return NEAR / (1 + styledCount(things, wish.style));
    case "notDye":
      return (
        NEAR / (1 + dyesShown(look).filter((dye) => dye === wish.dye).length)
      );
    case "atLeast":
      return share(things.length, wish.count);
    case "clingers":
      return share(look.clingers.length, wish.count);
    case "wornDye":
      return share(dyedCount(things, wish.dye), wish.count);
    case "matchFur": {
      const matched = dyedCount(things, look.dye);
      return share(matched - (things.length - matched), wish.count);
    }
    case "allSame": {
      const most = mostOfOneDye(things);
      return share(most - (things.length - most), wish.count);
    }
    case "rainbow": {
      const dyes = dyeCount(things);
      return share(dyes - (things.length - dyes), wish.count);
    }
    case "full":
      return share(
        WORN_SLOTS.filter((slot) => look[slot] !== undefined).length +
          (look.clingers.length > 0 ? 1 : 0),
        WORN_SLOTS.length + 1,
      );
    case "allNew":
      return share(
        WORN_SLOTS.filter((slot) => isNewIn(look, arrived, slot)).length,
        WORN_SLOTS.length,
      );
    case "newFur":
      return share(
        [
          look.cut !== arrived.cut,
          look.dye !== arrived.dye,
          look.charge !== arrived.charge,
        ].filter(Boolean).length,
        3,
      );
    case "copyThings":
      return share(
        COPIED_SLOTS.filter((slot) => look[slot]?.id === photo[slot]?.id)
          .length,
        COPIED_SLOTS.length,
      );
    case "copyFur":
      return share(
        [look.cut === photo.cut, look.dye === photo.dye].filter(Boolean).length,
        2,
      );
    case "dropped": {
      const before = thingsWorn(arrived).map(({ id }) => id);
      return NEAR / (1 + things.filter(({ id }) => before.includes(id)).length);
    }
    case "bare":
      return (
        NEAR /
        (1 + wish.slots.filter((slot) => look[slot] !== undefined).length)
      );
    case "slot":
    case "item":
    case "both":
    case "place":
    case "furDye":
    case "match":
    case "charge":
    case "notCharge":
    case "pattern":
    case "newCut":
    case "newDye":
    case "newPlace":
    case "atMost":
    case "copyPlace":
      return 0;
  }
}

/** Returns how near a look is to granting all of a request's wishes, each wish's nearness added up in their order. */
function lookScore(
  wishes: Wishes<VisitWish<LookWish>>,
  look: Look,
  visitor: Visitor,
): number {
  const things = thingsWorn(look);
  return wishes.reduce(
    (sum, wish) => sum + lookNearness(wish, look, visitor, things),
    0,
  );
}

/**
 * Returns the fewest changes a beam search finds from the look a request's
 * fuzzball arrives in to one that grants all 3 of its wishes, and that look,
 * or none where it finds none: one change at a time, keeping at each the
 * looks nearest all 3, those it scores alike in the order it found them,
 * and never a look it has seen.
 *
 * A wider search might find a shorter path, though this width and depth
 * stay fixed to keep the visit report reproducible.
 */
export function fewestChanges(
  request: RequestVisit,
  wardrobe: Wardrobe,
  { width = SEARCH_WIDTH, depth = SEARCH_DEPTH }: SearchLimits = {},
): FoundLook | undefined {
  const arrived = laidOut(request.arrives);
  const visitor = visitorOf(request, request.arrives);
  const keeps = request.keeps ?? NO_KEEPS;
  const granted = (look: Look): boolean =>
    judgeLook(request.wishes, look, visitor).stars === MOST_STARS;
  if (granted(arrived)) return { changes: 0, look: arrived };
  const seen = new Set([JSON.stringify(arrived)]);
  let beam = [arrived];
  for (let changes = 1; changes <= depth; changes++) {
    const next: { readonly look: Look; readonly score: number }[] = [];
    for (const look of beam) {
      for (const changed of oneChangeFrom(look, wardrobe, keeps)) {
        const key = JSON.stringify(changed);
        if (seen.has(key)) continue;
        seen.add(key);
        if (granted(changed)) return { changes, look: changed };
        next.push({
          look: changed,
          score: lookScore(request.wishes, changed, visitor),
        });
      }
    }
    next.sort((a, b) => b.score - a.score);
    beam = next.slice(0, width).map(({ look }) => look);
    if (beam.length === 0) return undefined;
  }
  return undefined;
}
