// The design's sketch's players of the visits, ported: for a request, its
// search for the fewest changes from the look a fuzzball arrives in to one
// that grants all 3 wishes, and its random dresser (sketch/solve.mjs); for a
// guest, its random decorator and its search for the fewest things in a
// guest room that grants all 3 (playGuest() in sketch/house.mjs). Each
// plays with what a player owns on reaching the visit, judges by the game's
// own judge, and draws from the sketch's own seeded numbers, so it finds
// what sketch/results.md says the sketch's found. The report
// (tools/report-visits.mjs) loads it through Vite, so this is held as the
// rules are (eslint.config.js), to their fence.

import { itemAt } from "@fz/core/records";
import { clearSlot, dyeOf } from "@fz/dress-up/rules/slots";
import { drawFrom } from "@fz/dress-up/rules/surprise";
import { MOST_STARS, type Wishes } from "@fz/dress-up/rules/wishes";
import { type BackdropId, isBackdropId } from "../rules/catalog/backdrops";
import { CHARGE_LEVELS } from "../rules/catalog/charges";
import { type CutId, isCutId } from "../rules/catalog/cuts";
import { DYE_IDS, type DyeId } from "../rules/catalog/dyes";
import { type PatternId, isPatternId } from "../rules/catalog/patterns";
import type { RoomThingId } from "../rules/catalog/room_things";
import {
  type ThingSlot,
  WORN_SLOTS,
  type WornSlot,
} from "../rules/catalog/slots";
import {
  LOOSE_SPOTS,
  SPOT_IDS,
  SPOT_RULES,
  type SpotId,
} from "../rules/catalog/spots";
import {
  type ThingId,
  WARDROBE,
  type WardrobeId,
  isThingId,
} from "../rules/catalog/wardrobe";
import type { Progress } from "../rules/game/game";
import type { Decor, Placed } from "../rules/house/decor";
import { surpriseRoom } from "../rules/house/surprise";
import { judgeLook, judgeRoom } from "../rules/judge/judge";
import {
  type ThingShown,
  dyesShown,
  thingsWorn,
} from "../rules/judge/look_things";
import {
  COPIED_SLOTS,
  type Visitor,
  dyeCount,
  lookGrants,
  styledCount,
  visitorOf,
} from "../rules/judge/look_wishes";
import {
  dyeIn,
  roomGrants,
  styledCount as styledInRoom,
} from "../rules/judge/room_wishes";
import type { LookWish, RoomWish, VisitWish } from "../rules/judge/wishes";
import { CLING_SPOTS, type Look, type Worn } from "../rules/look/look";
import { idsOwned, surpriseLook } from "../rules/look/surprise";
import { ownedRoomThings, ownedTiles } from "../rules/visits/gifts";
import { GUESTS } from "../rules/visits/guests";
import { REQUESTS } from "../rules/visits/requests";
import {
  type GuestVisit,
  type Kept,
  type RequestVisit,
  type Visit,
  keyOf,
} from "../rules/visits/visit";
import { seeded } from "./dice";

/** Describes what a player has to dress a fuzzball with, as the sketch's solver lays it out: the cuts, patterns and backdrops owned, and the things of each slot, each in the order owned. */
export interface Wardrobe {
  readonly cuts: readonly CutId[];
  readonly patterns: readonly PatternId[];
  readonly backdrops: readonly BackdropId[];
  readonly things: Readonly<Record<ThingSlot, readonly ThingId[]>>;
}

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

/** Describes how often a random player earns at least 1, at least 2 and all 3 stars, each a share from 0 to 1. */
export type StarShares = readonly [number, number, number];

/** Describes how many rooms a guest's random decorator tries, and how many climbs its search makes, of so many steps each. */
export interface GuestLimits {
  readonly rooms?: number;
  readonly climbs?: number;
  readonly steps?: number;
}

/** Describes a guest room a search found that grants all 3 wishes: how many things it holds besides its walls and floor, and the room. */
export interface FoundRoom {
  readonly things: number;
  readonly decor: Decor;
}

/** Describes a guest played: how often its random decorator earns each star, and the room with the fewest things its search found that grants all 3 wishes, none where it found none. */
export interface GuestPlayed {
  readonly atLeast: StarShares;
  readonly fewest: FoundRoom | undefined;
}

/** How many of the looks nearest all 3 wishes the search keeps at each change, as the sketch's does. */
const SEARCH_WIDTH = 120;

/** How many changes the search makes before it gives up, as the sketch's does. */
const SEARCH_DEPTH = 22;

/** How many looks the random dresser tries, and rooms the random decorator, as the sketch's do. */
export const RANDOM_TRIES = 4000;

/** How many climbs a guest's search makes from a bare room, as the sketch's does. */
const CLIMBS = 60;

/** How many steps each climb of a guest's search takes, as the sketch's does. */
const CLIMB_STEPS = 400;

/** What the sketch mixes into a visit's seed: a prime, times a request's id's length or a guest's number, and the tries added. */
const SEED_PRIME = 7919;

/** The most a wish not yet granted counts toward the look nearest it, so a look that grants it always counts more. */
const NEAR = 0.9;

/** What a wish for nothing but things of a style counts where nothing is worn. */
const NOTHING_WORN = 0.2;

/** The things a guest's search starts each climb from: painted walls and a floor of boards. */
const BARE_ROOM: Decor = { walls: { id: "paint" }, floor: { id: "boards" } };

/** Returns the wardrobe's tiles a player owns on reaching a request, by its number, every request before it having given a star, as the sketch's `wardrobeAt()` has it. */
export function tilesAt(number: number): readonly WardrobeId[] {
  return [...ownedTiles(starsBefore(REQUESTS, number))];
}

/** Returns the room things a player owns on reaching a guest, by its number, every guest before it having given a star, as the sketch's `decorHave()` has it. */
export function roomThingsAt(number: number): ReadonlySet<RoomThingId> {
  return ownedRoomThings(starsBefore(GUESTS, number));
}

/** Returns a star from each visit of a list before a number. */
function starsBefore(
  visits: readonly { readonly number: number; readonly data: Visit }[],
  number: number,
): Progress["stars"] {
  return Object.fromEntries(
    visits
      .filter((entry) => entry.number < number)
      .map(({ data }) => [keyOf(data), 1]),
  );
}

/** Returns the wardrobe the sketch's solver dresses from, laid out from the tiles owned, each kind in the order owned. */
export function wardrobeOf(owned: Iterable<WardrobeId>): Wardrobe {
  const tiles = [...owned];
  const things = tiles.filter(isThingId);
  const inSlot = (slot: ThingSlot): readonly ThingId[] =>
    things.filter((id) => WARDROBE[id].slot === slot);
  return {
    cuts: idsOwned(tiles, "cut", isCutId),
    patterns: idsOwned(tiles, "pattern", isPatternId),
    backdrops: idsOwned(tiles, "backdrop", isBackdropId),
    things: {
      hat: inSlot("hat"),
      glasses: inSlot("glasses"),
      neck: inSlot("neck"),
      face: inSlot("face"),
      seat: inSlot("seat"),
      clingers: inSlot("clingers"),
    },
  };
}

/**
 * Returns a look with a thing in a slot, the slot keeping its place among
 * the look's keys where it held something, and coming last where it
 * didn't, as the sketch's spread puts it.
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
 * Returns a look laid out as the sketch's `lookOf()` lays out a fuzzball
 * arriving: its fur, its clingers and its backdrop, then its pattern's
 * second dye where it has one, then its things in their slots' order.
 *
 * The search tells one look from another by its JSON, as the sketch's
 * does, so the order of a look's keys counts: two ways to a look that put
 * on its things in another order are two looks to it, as to the sketch's.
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
 * Returns every look one change away from a look, in the sketch's order,
 * leaving alone what a request keeps: each slot's thing taken off, dyed
 * each other dye or swapped for another owned; a clinger stuck in the next
 * place in the fur, taken out or dyed; and, unless the request keeps the
 * fur, a cut, a dye, a second dye where the fur has a pattern, a pattern
 * and a charge; then a backdrop.
 *
 * A thing dyed is written with its dye, even where that is its own, and a
 * second dye even where it is Cotton white, as the sketch writes them.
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
      for (const dye of DYE_IDS) {
        if (dye !== dyeOf(worn, WARDROBE)) {
          out.push(wearing(look, slot, { id: worn.id, dye }));
        }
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
    for (const dye of DYE_IDS) {
      if (dye !== dyeOf(clinger, WARDROBE)) {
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

/** Returns how many of a look's things show a dye. */
function dyedCount(things: readonly ThingShown[], dye: DyeId): number {
  return things.filter((thing) => thing.dye === dye).length;
}

/** Returns how many things show the dye that the most of them show, none for no things. */
function mostOfOneDye(things: readonly ThingShown[]): number {
  const counts = new Map<DyeId, number>();
  for (const { dye } of things) counts.set(dye, (counts.get(dye) ?? 0) + 1);
  return Math.max(0, ...counts.values());
}

/**
 * Returns how near a look is to granting a request's wish, from 0 to 1, as
 * the sketch's search reckons it: 1 where it grants it, and otherwise a
 * share of {@link NEAR} for a wish that counts things, so a search can tell
 * progress toward it, or 0 for one it can't.
 */
export function lookNearness(
  { wish }: VisitWish<LookWish>,
  look: Look,
  visitor: Visitor,
): number {
  if (lookGrants(wish, look, visitor)) return 1;
  const { arrived, photo } = visitor;
  const things = thingsWorn(look);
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
        WORN_SLOTS.filter((slot) => {
          const before = arrived[slot];
          const now = look[slot];
          return (
            before === undefined || (now !== undefined && now.id !== before.id)
          );
        }).length,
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
        3,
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

/** Returns how near a look is to granting all of a request's wishes, each wish's nearness added up in their order, as the sketch's search scores it. */
function lookScore(
  wishes: Wishes<VisitWish<LookWish>>,
  look: Look,
  visitor: Visitor,
): number {
  return wishes.reduce(
    (sum, wish) => sum + lookNearness(wish, look, visitor),
    0,
  );
}

/**
 * Returns the fewest changes a search finds from the look a request's
 * fuzzball arrives in to one that grants all 3 of its wishes, and that look,
 * or none where it finds none, as the sketch's search finds them: one change
 * at a time, keeping at each the looks nearest all 3, those it scores alike
 * in the order it found them, and never a look it has seen.
 *
 * It finds what the sketch's finds, which no shorter way it found beats,
 * though a wider search might find one.
 */
export function fewestChanges(
  request: RequestVisit,
  wardrobe: Wardrobe,
  { width = SEARCH_WIDTH, depth = SEARCH_DEPTH }: SearchLimits = {},
): FoundLook | undefined {
  const arrived = laidOut(request.arrives);
  const visitor = visitorOf(request, request.arrives);
  const keeps = request.keeps ?? [];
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

/**
 * Returns how many visits earn at least 1, at least 2 and all 3 stars, by
 * the stars each earned, as shares of them all.
 *
 * @throws {RangeError} For no visits, which no share can be taken of.
 */
function sharesOf(stars: readonly number[]): StarShares {
  if (stars.length === 0) {
    throw new RangeError("A random player takes a share of 1 try or more.");
  }
  const atLeast = (least: number): number =>
    stars.filter((each) => each >= least).length / stars.length;
  return [atLeast(1), atLeast(2), atLeast(3)];
}

/**
 * Returns how often a look drawn at random from what a player owns earns a
 * request at least 1, at least 2 and all 3 stars, each look drawn as
 * Surprise me draws one, which is the sketch's `randomLook()` draw for
 * draw, from the sketch's seeded numbers, as its random dresser plays.
 */
export function randomDresser(
  request: RequestVisit,
  owned: readonly WardrobeId[],
  looks = RANDOM_TRIES,
): StarShares {
  const random = seeded(request.id.length * SEED_PRIME + looks);
  const roll = {
    owned,
    arrived: request.arrives,
    keeps: request.keeps ?? [],
    random,
  };
  const visitor = visitorOf(request, request.arrives);
  const stars = Array.from({ length: looks }, () => {
    const { look } = surpriseLook(request.arrives, roll);
    return judgeLook(request.wishes, look, visitor).stars;
  });
  return sharesOf(stars);
}

/** Returns how many of a room's spots that may be left bare hold something. */
function looseFilled(decor: Decor): number {
  return LOOSE_SPOTS.filter((spot) => decor[spot] !== undefined).length;
}

/**
 * Returns how near a room is to granting a guest's wish, from 0 to 1, as
 * the sketch's search reckons it: 1 where it grants it, and otherwise the
 * share it has of what a wish that counts asks, or 0 for one that doesn't
 * count.
 */
export function roomNearness(
  { wish }: VisitWish<RoomWish>,
  decor: Decor,
): number {
  if (roomGrants(wish, decor)) return 1;
  switch (wish.ask) {
    case "style":
      return styledInRoom(decor, wish.style) / wish.count;
    case "dye":
      return (
        SPOT_IDS.filter((spot) => dyeIn(decor, spot) === wish.dye).length /
        wish.count
      );
    case "full":
      return looseFilled(decor) / LOOSE_SPOTS.length;
    case "spot":
    case "bare":
    case "thing":
    case "noStyle":
    case "sameDye":
      return 0;
  }
}

/** Returns how near a room is to granting all of a guest's wishes, each wish's nearness added up in their order, less a hundredth for each thing besides its walls and floor, as the sketch's search scores it. */
function roomScore(wishes: Wishes<VisitWish<RoomWish>>, decor: Decor): number {
  return (
    wishes.reduce((sum, wish) => sum + roomNearness(wish, decor), 0) -
    looseFilled(decor) / 100
  );
}

/**
 * Returns a room with a spot given a thing, or taken out of it, or the room
 * as it is where the spot is bare already, or must hold something.
 */
function withSpot(
  decor: Decor,
  spot: SpotId,
  placed: Placed | undefined,
): Decor {
  if (placed !== undefined) return { ...decor, [spot]: placed };
  return clearSlot(decor, spot, SPOT_RULES)?.dressable ?? decor;
}

/**
 * Returns a guest played two ways, as the sketch's `playGuest()` plays it,
 * from the room things a player owns on reaching it: how often a room done
 * at random, as Surprise me does one, which is the sketch's
 * `randomDecor()` draw for draw, earns at least 1, at least 2 and all 3
 * stars; and the room with the fewest things a search finds that grants
 * all 3 wishes. The search climbs from a bare room, a step at a time
 * putting a spot's thing from a room done at random in its place, or
 * taking it out, and keeping the change where it brings the wishes no
 * further off.
 *
 * Both draw from the sketch's seeded numbers in turn, the decorator's rooms
 * first, so the search finds the sketch's room only after as many rooms.
 */
export function playGuest(
  guest: GuestVisit,
  owned: ReadonlySet<RoomThingId>,
  {
    rooms = RANDOM_TRIES,
    climbs = CLIMBS,
    steps = CLIMB_STEPS,
  }: GuestLimits = {},
): GuestPlayed {
  const random = seeded(SEED_PRIME * guest.number + rooms);
  const stars = Array.from(
    { length: rooms },
    () =>
      judgeRoom(guest.wishes, surpriseRoom(BARE_ROOM, owned, random).decor)
        .stars,
  );
  let fewest: FoundRoom | undefined;
  for (let climb = 0; climb < climbs; climb++) {
    let decor = BARE_ROOM;
    for (let step = 0; step < steps; step++) {
      const fresh = surpriseRoom(decor, owned, random).decor;
      const spot = drawFrom(SPOT_IDS, random);
      const next = withSpot(decor, spot, fresh[spot]);
      if (roomScore(guest.wishes, next) >= roomScore(guest.wishes, decor)) {
        decor = next;
      }
    }
    const things = looseFilled(decor);
    if (
      judgeRoom(guest.wishes, decor).stars === MOST_STARS &&
      (fewest === undefined || things < fewest.things)
    ) {
      fewest = { things, decor };
    }
  }
  return { atLeast: sharesOf(stars), fewest };
}
