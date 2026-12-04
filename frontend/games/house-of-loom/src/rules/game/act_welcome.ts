// Liana's welcome's half of the game's rules: a game waits on it as every
// page loads, and the player answers it once. Grant wishes begins the
// first request, as its tile at the front door does, for a player with no
// star yet, and goes to the front door for one with a star; Just play
// opens the house card; and the welcome closed with neither leaves the
// player where they are.

import { starsEarned } from "../visits/progress";
import type { VisitKey } from "../visits/visit";
import type { Tapped } from "./change";
import type { Game } from "./game";
import { actOnHouse } from "./act_house";
import { actOnVisit } from "./act_visits";

/** Every answer to Liana's welcome: Grant wishes, Just play, and the welcome closed with neither, at Esc or a tap beside it. */
export const WELCOME_ANSWERS = [
  "grantWishes",
  "justPlay",
  "close",
] as const satisfies readonly string[];

/** The first request, Request 1, which Grant wishes begins: the first of `set-1-opening-day.json`'s. */
const FIRST_REQUEST: VisitKey = "request:first-customer";

/** An answer to Liana's welcome, such as "justPlay". */
export type WelcomeAnswer = (typeof WELCOME_ANSWERS)[number];

/** Describes an answer to Liana's welcome. */
export interface WelcomeTap {
  readonly kind: "welcome";
  readonly answer: WelcomeAnswer;
}

/**
 * Returns Liana's welcome answered: the game it leads to, the welcome no
 * longer waiting, and what it changed, or null where it waits no longer.
 * Grant wishes begins the first request for a player with no star yet,
 * and goes to the front door, where they choose a visit, for one with a
 * star; Just play opens the house card; each as the tap that does so
 * elsewhere. The welcome closed, or an answer that leads nowhere, changes
 * nothing but the welcome.
 */
export function actOnWelcome(game: Game, answer: WelcomeAnswer): Tapped | null {
  if (game.welcomed) return null;
  const welcomed: Game = { ...game, welcomed: true };
  return (
    answered(welcomed, answer) ?? {
      game: welcomed,
      change: { kind: "welcomed" },
    }
  );
}

/** Returns where an answer leads, played on a game welcomed, or null for the welcome closed, or an answer that leads nowhere from where the player is. */
function answered(game: Game, answer: WelcomeAnswer): Tapped | null {
  switch (answer) {
    case "grantWishes":
      return starsEarned(game.progress.stars) === 0
        ? actOnVisit(game, { kind: "visit", visit: FIRST_REQUEST })
        : actOnVisit(game, { kind: "frontDoor" });
    case "justPlay":
      return actOnHouse(game, { kind: "house" });
    case "close":
      return null;
  }
}
