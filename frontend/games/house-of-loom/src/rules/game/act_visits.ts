// The visits' half of the game's rules: a visit begun, chosen at the front
// door or as the next after the one in play; Done, which judges the visit
// in play where it is played and keeps its stars; and the front door,
// which Choose on a visit's result goes to. Keep, on a result, is no tap
// of the game's: the visit stays in play as it was, and the shell closes
// the result.

import { stepsOf } from "@fz/core/undo";
import type { Judged } from "@fz/dress-up/rules/wishes";
import { GUEST_ROOM, strippedForGuest } from "../house/guest_room";
import { judgeLook, judgeRoom } from "../judge/judge";
import { visitorOf } from "../judge/look_wishes";
import { withJudged } from "../visits/progress";
import { type Visit, type VisitKey, keyOf } from "../visits/visit";
import {
  type VisitEntry,
  isVisitOpen,
  nextOf,
  visitEntry,
  visitInPlay,
} from "../visits/visits";
import type { Tapped } from "./change";
import { type Game, type InPlay, type Place, UNDO_DEPTH } from "./game";

/** Describes a tap on a visit's cards. */
export type VisitTap =
  /** A visit chosen at the front door, by its key, which begins it where it is open. */
  | { readonly kind: "visit"; readonly visit: VisitKey }
  /** Done, which judges the visit in play where it is played. */
  | { readonly kind: "done" }
  /** Next request or Next guest, on a visit's result, which begins the one after it where it is open. */
  | { readonly kind: "next" }
  /** The front door: Choose a request or Choose a guest on a visit's result, or the house card's Front door. */
  | { readonly kind: "frontDoor" };

/** The kinds of a tap on a visit's cards. */
const VISIT_TAPS = {
  visit: true,
  done: true,
  next: true,
  frontDoor: true,
} as const satisfies Readonly<Record<VisitTap["kind"], true>>;

/** The front door, where the visits are chosen. */
const FRONT_DOOR = { kind: "frontDoor" } as const satisfies Place;

/** Returns whether a tap is one on a visit's cards. */
export function isVisitTap(tap: { readonly kind: string }): tap is VisitTap {
  return Object.hasOwn(VISIT_TAPS, tap.kind);
}

/**
 * Returns a tap on a visit's cards played: the game it leads to and what
 * it changed, or null where it changes nothing, as a visit still locked,
 * Done with no visit in play or away from where it is played, or Next
 * after the last.
 */
export function actOnVisit(game: Game, tap: VisitTap): Tapped | null {
  switch (tap.kind) {
    case "visit": {
      const entry = visitEntry(tap.visit);
      return entry === undefined ? null : begun(game, entry);
    }
    case "done":
      return done(game);
    case "next": {
      const playing = visitInPlay(game);
      const after = playing === undefined ? undefined : nextOf(playing);
      return after === undefined ? null : begun(game, after);
    }
    case "frontDoor":
      if (game.place.kind === "frontDoor") return null;
      return {
        game: { ...game, place: FRONT_DOOR },
        change: { kind: "moved", from: game.place, to: FRONT_DOOR },
      };
  }
}

/**
 * Returns a visit begun where it is open, or null where it is locked: the
 * fuzzball before it hopping off where a visit was in play, the visitor on
 * the stage as it arrives, Undo's steps for the look let go; a request in
 * the dressing room, the shelf left open where the player is there, and a
 * guest in the guest room, stripped for it, the furniture's shelf open.
 */
function begun(game: Game, entry: VisitEntry): Tapped | null {
  if (!isVisitOpen(game.progress.stars, entry)) return null;
  const { data: visit } = entry;
  const inPlay: InPlay = { visit: keyOf(visit), arrived: visit.arrives };
  const arrived: Game = {
    ...game,
    look: visit.arrives,
    visit: inPlay,
    undo: { ...game.undo, look: stepsOf(UNDO_DEPTH) },
  };
  const change = {
    kind: "begin",
    visit,
    left: game.visit === undefined ? undefined : game.look,
  } as const;
  if (visit.kind === "guest") {
    const place: Place = { kind: "room", room: GUEST_ROOM, part: "big" };
    return { game: strippedForGuest({ ...arrived, place }), change };
  }
  const place: Place =
    game.place.kind === "dressingRoom"
      ? game.place
      : { kind: "dressingRoom", part: "hat" };
  return { game: { ...arrived, place }, change };
}

/**
 * Returns Done played: the visit in play judged where it is played, its
 * most stars kept and its gift woven on its first star, with its result's
 * gift; or null where no visit is in play, or the player is away from it.
 */
function done(game: Game): Tapped | null {
  const { visit: inPlay } = game;
  if (inPlay === undefined) return null;
  const playing = visitEntry(inPlay.visit)?.data;
  if (playing === undefined) return null;
  const judged = judgedWhere(game, playing, inPlay);
  if (judged === null) return null;
  const { progress, result } = withJudged(game.progress, playing, judged);
  return {
    game: { ...game, progress },
    change: { kind: "judged", visit: playing, judged, gift: result.gift },
  };
}

/** Returns the visit in play judged where it is played: a request in the dressing room, against the look, for the look it arrived in; a guest in the guest room, against the room; or null elsewhere. */
function judgedWhere(
  { place, look, house }: Game,
  visit: Visit,
  { arrived }: InPlay,
): Judged | null {
  switch (visit.kind) {
    case "request":
      return place.kind === "dressingRoom"
        ? judgeLook(visit.wishes, look, visitorOf(visit, arrived))
        : null;
    case "guest":
      return place.kind === "room" && place.room === GUEST_ROOM
        ? judgeRoom(visit.wishes, house[GUEST_ROOM])
        : null;
  }
}
