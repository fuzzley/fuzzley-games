// The dressing room's half of the game's rules: a tap in the dressing room
// played to the next game and what it changed. A tile still locked is
// refused, then a tap on a shelf the request in play keeps; each change of
// the look keeps a step for Undo, and says what it did to the visit's
// wishes; and a thing in the room the look stands in answers a tap, as in
// its room.

import { withStep } from "@fz/core/undo";
import { isBackdropId } from "../catalog/backdrops";
import { isWornSlot } from "../catalog/slots";
import type { SpotId } from "../catalog/spots";
import { WARDROBE, type WardrobeId } from "../catalog/wardrobe";
import { answerTap } from "../house/decorate";
import { roomStoodIn } from "../house/room_backdrop";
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
import type { Look } from "../look/look";
import { restart } from "../look/restart";
import { type Restyled, refused } from "../look/restyled";
import { ownedByKind, surpriseLook } from "../look/surprise";
import { undoLook } from "../look/undo";
import { shakeOffAll, swatch, takeOff, wear } from "../look/wear";
import type { PlaceTap, Tap, TapRules } from "./act";
import type { Tapped } from "./change";
import { type Game, type Part, type Place, requestInPlay } from "./game";

/** Describes the player in the dressing room, with the part whose shelf is open. */
export type InDressingRoom = Extract<Place, { readonly kind: "dressingRoom" }>;

/**
 * Returns a tap in the dressing room played: the game it leads to and what
 * it changed, the game as it was where the tap was refused, or null where
 * the tap changes nothing or is a room's.
 *
 * @throws {RangeError} Where Surprise me must draw a cut, a pattern or a
 *   backdrop and the player owns none of that kind, as `surpriseLook()` does.
 */
export function actInDressingRoom(
  game: Game,
  place: InDressingRoom,
  tap: PlaceTap,
  rules: TapRules,
): Tapped | null {
  const { look } = game;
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
    case "spot":
      return backdropAnswered(game, tap.spot);
    // A room's taps.
    case "spotShelf":
    case "roomThing":
    case "dressUp":
      return null;
    default: {
      const played = restyle(look, place.part, tap, rules, arrivedOf(game));
      return played === null ? null : restyled(game, played, rules);
    }
  }
}

/** Returns whether a tap is on a tile the player doesn't own yet: a thing's, a cut's, a pattern's or a backdrop's, since a dye, a charge and a room are never locked. */
export function isLocked(tap: Tap, owned: ReadonlySet<WardrobeId>): boolean {
  const tile = wardrobeTileOf(tap);
  return tile !== null && !owned.has(tile);
}

/** Returns a tap that changes the look played on it, refused where its tile is locked or its shelf kept, or null where it changes nothing. */
function restyle(
  look: Look,
  open: Part,
  tap: Exclude<
    PlaceTap,
    {
      readonly kind:
        | "shelf"
        | "hold"
        | "letGo"
        | "hop"
        | "undo"
        | "spot"
        | "spotShelf"
        | "roomThing"
        | "dressUp";
    }
  >,
  rules: TapRules,
  arrived: Look | undefined,
): Restyled | null {
  const { owned, keeps } = rules;
  if (isLocked(tap, owned)) return refused(look, { why: "locked" });
  switch (tap.kind) {
    case "thing":
      return (
        refusedIfKept(look, WARDROBE[tap.id].slot, keeps) ?? wear(look, tap.id)
      );
    case "cut":
      return refusedIfKept(look, "cut", keeps) ?? cutFur(look, tap.id);
    case "dye":
      return refusedIfKept(look, "dye", keeps) ?? dyeFur(look, tap.id);
    case "pattern":
      return refusedIfKept(look, "pattern", keeps) ?? patternFur(look, tap.id);
    case "charge":
      return refusedIfKept(look, "charge", keeps) ?? chargeFur(look, tap.id);
    case "step":
      return refusedIfKept(look, "charge", keeps) ?? stepCharge(look);
    case "backdrop":
      return standOn(look, tap.id);
    case "nothing":
      return isWornSlot(open)
        ? (refusedIfKept(look, open, keeps) ?? takeOff(look, open))
        : null;
    case "swatch":
      return refusedIfKept(look, open, keeps) ?? swatch(look, open, tap.dye);
    case "shake":
      return shakeOffAll(look);
    case "restart":
      return restart(look, arrived);
    case "surprise":
      // A roll that lands on the look shown plays all the same, keeping a
      // step for Undo, as the design's act() does.
      return surpriseLook(look, {
        owned: ownedByKind(owned),
        arrived,
        keeps,
        random: rules.random,
      });
  }
}

/** Returns the look the request in play arrived in, or none where no request is in play. */
function arrivedOf(game: Game): Look | undefined {
  return requestInPlay(game)?.arrived;
}

/** Returns the wardrobe's tile a tap is on, or null for a tap on none. */
function wardrobeTileOf(tap: Tap): WardrobeId | null {
  switch (tap.kind) {
    case "thing":
      return tap.id;
    case "cut":
      return `cut:${tap.id}`;
    case "pattern":
      return `pattern:${tap.id}`;
    case "backdrop":
      return isBackdropId(tap.id) ? `backdrop:${tap.id}` : null;
    default:
      return null;
  }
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
  undo?: Game["undo"],
): Tapped {
  if (change.kind === "refused") return { game, change };
  const steps = undo ?? {
    ...game.undo,
    look: withStep(game.undo.look, game.look),
  };
  return {
    game: { ...game, look, undo: steps },
    change: { ...change, wishes: rules.turn(game.look, look) },
  };
}

/**
 * Returns a thing in the room the look stands in, behind the fuzzball in
 * the dressing room, tapped: it answers, as it does in its room, and where
 * it has a light, the light is turned on or off and kept with the room, no
 * step kept for Undo, which goes back through the look's, and the game as
 * it was where it has none; or null where the look stands on a backdrop,
 * or the spot holds nothing that answers.
 */
function backdropAnswered(game: Game, spot: SpotId): Tapped | null {
  const room = roomStoodIn(game.look);
  const answered = room === null ? null : answerTap(game.house[room], spot);
  if (room === null || answered === null) return null;
  const { decor, change } = answered;
  const house = { ...game.house, [room]: decor };
  return {
    game: decor === game.house[room] ? game : { ...game, house },
    change: { ...change, room },
  };
}
