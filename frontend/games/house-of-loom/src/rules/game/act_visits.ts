// The visits' half of the game's rules: a visit begun, chosen at the front
// door or as the next after the one in play, from the look and the house
// the player left at home; Done, which judges the visit in play where it
// is played and keeps its stars; the front door, come to over the place
// the page shows, which Choose on a visit's result goes to; and a visit
// left, which gives back what the player left at home. Keep, on a result,
// is no tap of the game's: the visit stays in play as it was, and the
// shell closes the result.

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
import type { Game, Home, InPlay, Place } from "./game";
import { dressingRoomFrom, movedTo, placeShown, roomEntered } from "./places";
import { lookStepsLetGo, roomStepsLetGo } from "./undo_steps";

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
      return movedTo(game, { kind: "frontDoor", over: placeShown(game.place) });
  }
}

/**
 * Returns a visit begun where it is open, or null where it is locked: the
 * fuzzball before it hopping off where a visit was in play, the visitor on
 * the stage as it arrives, the house as the player left it at home, Undo's
 * steps for the look let go; a request in the dressing room, the shelf
 * left open where the page shows it, and a guest in the guest room,
 * stripped for it, the furniture's shelf open.
 */
function begun(game: Game, entry: VisitEntry): Tapped | null {
  if (!isVisitOpen(game.progress.stars, entry)) return null;
  const { data: visit } = entry;
  const home = homeOf(game);
  const inPlay: InPlay = { visit: keyOf(visit), arrived: visit.arrives, home };
  const arrived: Game = {
    ...game,
    look: visit.arrives,
    house: home.house,
    visit: inPlay,
    undo: lookStepsLetGo(game.undo),
  };
  const change = {
    kind: "begin",
    visit,
    left: game.visit === undefined ? undefined : game.look,
  } as const;
  if (visit.kind === "guest") {
    const place = roomEntered(GUEST_ROOM);
    return { game: strippedForGuest({ ...arrived, place }), change };
  }
  const place = dressingRoomFrom(game.place);
  return { game: { ...arrived, place }, change };
}

/** Returns what the player left at home: as the visit in play keeps it, or the look and the house as they are where none is, or one kept without it. */
function homeOf({ visit, look, house }: Game): Home {
  return visit?.home ?? { look, house };
}

/**
 * Returns a game with the visit in play ended, the look and the house the
 * player left at home for it given back, with Undo's steps for the look and
 * the guest room let go, so Undo can't bring back the visit's; or the game
 * as it is where no visit is in play. A visit kept without a home ends
 * leaving the look and the house as they are.
 */
export function visitLeft(game: Game): Game {
  const { visit, undo } = game;
  if (visit === undefined) return game;
  const { home } = visit;
  if (home === undefined) return { ...game, visit: undefined };
  return {
    ...game,
    look: home.look,
    house: home.house,
    visit: undefined,
    undo: roomStepsLetGo(lookStepsLetGo(undo), GUEST_ROOM),
  };
}

/**
 * Returns Done played: the visit in play judged where it is played, its
 * most stars kept and its gift woven on its first star, with its result's
 * gift; or null where no visit is in play, or the player is away from it.
 */
function done(game: Game): Tapped | null {
  const playing = visiting(game);
  if (playing === undefined || !playsIn(game.place, playing.entry.data)) {
    return null;
  }
  const { entry, judged } = playing;
  const { progress, result } = withJudged(game.progress, entry.data, judged);
  return {
    game: { ...game, progress },
    change: { kind: "judged", visit: entry.data, judged, gift: result.gift },
  };
}

/** Describes the visit in play as the game stands: the visit in its list, and its wishes judged. */
export interface Visiting {
  readonly entry: VisitEntry;
  readonly judged: Judged;
}

/**
 * Returns the visit in play with its wishes judged as the game stands,
 * wherever the player is: a request's against the look, for the look it
 * arrived in, a guest's against the guest room; or none where no visit is
 * in play, or one the visits' files no longer have.
 */
export function visiting(game: Game): Visiting | undefined {
  const { visit: inPlay } = game;
  if (inPlay === undefined) return undefined;
  const entry = visitEntry(inPlay.visit);
  return entry === undefined
    ? undefined
    : { entry, judged: judgedOf(game, entry.data, inPlay) };
}

/** Returns whether a visit is played in a place, as Done judges it: a request in the dressing room, a guest in the guest room. */
export function playsIn(place: Place, visit: Visit): boolean {
  switch (visit.kind) {
    case "request":
      return place.kind === "dressingRoom";
    case "guest":
      return place.kind === "room" && place.room === GUEST_ROOM;
  }
}

/** Returns a visit in play judged: a request against the look, for the look it arrived in; a guest against the guest room. */
function judgedOf(
  { look, house }: Game,
  visit: Visit,
  { arrived }: InPlay,
): Judged {
  switch (visit.kind) {
    case "request":
      return judgeLook(visit.wishes, look, visitorOf(visit, arrived));
    case "guest":
      return judgeRoom(visit.wishes, house[GUEST_ROOM]);
  }
}
