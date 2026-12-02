// The dressing room's half of the game's rules: a game begun, and a tap in
// the dressing room played to the next game and what it changed. A tile
// still locked is refused, then a tap on a shelf the request in play
// keeps; each change of the look keeps a step for Undo, and says what it
// did to the visit's wishes.

import { isOneOf, recordOf } from "@fz/core/records";
import { stepsOf, withStep } from "@fz/core/undo";
import type { WishTurn } from "@fz/dress-up/rules/wishes";
import { isBackdropId } from "../catalog/backdrops";
import type { Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import { ROOM_IDS } from "../catalog/rooms";
import { WORN_SLOTS } from "../catalog/slots";
import { type ThingId, WARDROBE, type WardrobeId } from "../catalog/wardrobe";
import type { House } from "../house/decor";
import { standOn } from "../look/backdrop";
import {
  chargeFur,
  cutFur,
  dyeFur,
  patternFur,
  springCharge,
  stepCharge,
} from "../look/fur";
import { refusedIfKept } from "../look/keeps";
import { BARE, type Look, type Setting } from "../look/look";
import { restart } from "../look/restart";
import { type Restyled, refused } from "../look/restyled";
import { undoLook } from "../look/undo";
import { shakeOffAll, swatch, takeOff, wear } from "../look/wear";
import type { Kept } from "../visits/visit";
import type { Tapped } from "./change";
import { type Game, type Part, UNDO_DEPTH } from "./game";

/** Describes a tap in the dressing room. */
export type Tap =
  /** A thing's tile, which puts it on, or takes it off where it is worn. */
  | { readonly kind: "thing"; readonly id: ThingId }
  /** A cut's tile. */
  | { readonly kind: "cut"; readonly id: CutId }
  /** A dye's tile, on the fur's shelf. */
  | { readonly kind: "dye"; readonly id: DyeId }
  /** A pattern's tile. */
  | { readonly kind: "pattern"; readonly id: PatternId }
  /** A charge's tile. */
  | { readonly kind: "charge"; readonly id: Charge }
  /** A backdrop's tile, or a room's on the backdrop's shelf. */
  | { readonly kind: "backdrop"; readonly id: Setting }
  /** The open shelf's Nothing. */
  | { readonly kind: "nothing" }
  /** A swatch, which dyes what the open shelf has on. */
  | { readonly kind: "swatch"; readonly dye: DyeId }
  /** Shake off. */
  | { readonly kind: "shake" }
  /** Enter on the fuzzball, or C, which steps its charge a level. */
  | { readonly kind: "step" }
  /** The fuzzball held, its fur charging. */
  | { readonly kind: "hold" }
  /** The fuzzball let go at the level its hold reached, or the touch on it taken away at the charge it began at. */
  | { readonly kind: "letGo"; readonly reached: number }
  /** The fuzzball tapped, or let go too soon to charge. */
  | { readonly kind: "hop" }
  /** Restart. */
  | { readonly kind: "restart" }
  /** Undo. */
  | { readonly kind: "undo" }
  /** Another part's tab, which opens its shelf. */
  | { readonly kind: "shelf"; readonly part: Part };

/** Describes what a tap in the dressing room reads beside the game: what the player owns, what the request in play keeps, and what a change of the look does to its wishes. */
export interface TapRules {
  /** The wardrobe's tiles the player owns, the rest locked. */
  readonly owned: ReadonlySet<WardrobeId>;
  /** What the request in play keeps, none where no request is in play. */
  readonly keeps: readonly Kept[];
  /** Returns what a change of the look does to the wishes of the visit in play. */
  readonly turn: (was: Look, is: Look) => WishTurn;
}

/** What a change does to the wishes where no visit is in play: it grants none and breaks none. */
export const NO_WISHES: WishTurn = { ticked: [], unticked: [], minded: false };

/** Returns a game begun: the plain fuzzball in the dressing room with the hats' shelf open, the house as it is handed, and nothing played. */
export function gameBegun(house: House): Game {
  return {
    place: { kind: "dressingRoom", part: "hat" },
    look: BARE,
    house,
    visit: undefined,
    undo: {
      look: stepsOf(UNDO_DEPTH),
      rooms: recordOf(ROOM_IDS, () => stepsOf(UNDO_DEPTH)),
    },
    progress: { stars: {}, woven: undefined },
    album: [],
  };
}

/**
 * Returns a tap in the dressing room played: the game it leads to and what
 * it changed, the game as it was where the tap was refused, or null where
 * the tap changes nothing or the player is somewhere else.
 */
export function act(game: Game, tap: Tap, rules: TapRules): Tapped | null {
  const { place, look } = game;
  if (place.kind !== "dressingRoom") return null;
  switch (tap.kind) {
    case "shelf":
      if (tap.part === place.part) return null;
      return {
        game: { ...game, place: { ...place, part: tap.part } },
        change: { kind: "shelf", part: tap.part },
      };
    case "hold": {
      const kept = refusedIfKept(look, "charge", rules.keeps);
      if (kept !== null) return restyled(game, kept, rules);
      return { game, change: { kind: "hold", from: look.charge } };
    }
    case "letGo": {
      // Kept fur refused the hold, so its let go changes nothing.
      const kept = refusedIfKept(look, "charge", rules.keeps);
      const sprung = kept === null ? springCharge(look, tap.reached) : null;
      if (sprung === null) return { game, change: { kind: "letGo" } };
      return restyled(game, sprung, rules);
    }
    case "hop": {
      // Kept fur refused the hold, so its tap changes nothing.
      const kept = refusedIfKept(look, "charge", rules.keeps);
      return kept === null ? { game, change: { kind: "hop" } } : null;
    }
    case "undo": {
      const undone = undoLook(look, game.undo.look);
      if (undone === null) return null;
      const undo = { ...game.undo, look: undone.steps };
      return restyled(game, undone.restyled, rules, undo);
    }
    default: {
      const played = restyle(look, place.part, tap, rules, arrivedOf(game));
      return played === null ? null : restyled(game, played, rules);
    }
  }
}

/** Returns a tap that changes the look played on it, refused where its tile is locked or its shelf kept, or null where it changes nothing. */
function restyle(
  look: Look,
  open: Part,
  tap: Exclude<
    Tap,
    { readonly kind: "shelf" | "hold" | "letGo" | "hop" | "undo" }
  >,
  rules: TapRules,
  arrived: Look | undefined,
): Restyled | null {
  const { owned, keeps } = rules;
  switch (tap.kind) {
    case "thing":
      return (
        locked(look, owned, tap.id) ??
        refusedIfKept(look, WARDROBE[tap.id].slot, keeps) ??
        wear(look, tap.id)
      );
    case "cut":
      return (
        locked(look, owned, `cut:${tap.id}`) ??
        refusedIfKept(look, "cut", keeps) ??
        cutFur(look, tap.id)
      );
    case "dye":
      return refusedIfKept(look, "dye", keeps) ?? dyeFur(look, tap.id);
    case "pattern":
      return (
        locked(look, owned, `pattern:${tap.id}`) ??
        refusedIfKept(look, "pattern", keeps) ??
        patternFur(look, tap.id)
      );
    case "charge":
      return refusedIfKept(look, "charge", keeps) ?? chargeFur(look, tap.id);
    case "step":
      return refusedIfKept(look, "charge", keeps) ?? stepCharge(look);
    case "backdrop":
      return (
        (isBackdropId(tap.id)
          ? locked(look, owned, `backdrop:${tap.id}`)
          : null) ?? standOn(look, tap.id)
      );
    case "nothing":
      return isOneOf(open, WORN_SLOTS)
        ? (refusedIfKept(look, open, keeps) ?? takeOff(look, open))
        : null;
    case "swatch":
      return refusedIfKept(look, open, keeps) ?? swatch(look, open, tap.dye);
    case "shake":
      return shakeOffAll(look);
    case "restart":
      return restart(look, arrived);
  }
}

/** Returns the look the request in play arrived in, or none where no request is in play. */
function arrivedOf({ visit }: Game): Look | undefined {
  return visit?.visit.startsWith("request:") === true
    ? visit.arrived
    : undefined;
}

/** Returns a tile's tap refused, the look as it was, where the player doesn't own the tile, or null where they do. */
function locked(
  look: Look,
  owned: ReadonlySet<WardrobeId>,
  tile: WardrobeId,
): Restyled | null {
  return owned.has(tile) ? null : refused(look, { why: "locked" });
}

/**
 * Returns a game with a tap on its look played: refused, the game as it
 * was, or the look changed, with what the change did to the visit's
 * wishes and Undo's steps, which keep the look it changed from but for
 * Undo's own.
 */
function restyled(
  game: Game,
  { look, change }: Restyled,
  rules: TapRules,
  undo: Game["undo"] = {
    ...game.undo,
    look: withStep(game.undo.look, game.look),
  },
): Tapped {
  if (change.kind === "refused") return { game, change };
  return {
    game: { ...game, look, undo },
    change: withWishes(change, rules.turn(game.look, look)),
  };
}

/** Returns a change of the look with what it did to the visit's wishes. */
function withWishes<C extends object>(
  change: C,
  wishes: WishTurn,
): C & { readonly wishes: WishTurn } {
  return { ...change, wishes };
}
