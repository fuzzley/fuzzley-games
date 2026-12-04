// Liana's welcome answered, for a spec that renders the whole page about
// something else: the welcome waits as every page loads, and would stand
// over the page and take its focus.

import type { Tap } from "../rules/game/act";

/**
 * The tap that answers Liana's welcome with no choice, leaving the player
 * where they are: a spec that renders the whole page plays it once the
 * game is taken up and before the page renders, so the welcome never
 * loads.
 */
export const WELCOME_CLOSED = {
  kind: "welcome",
  answer: "close",
} as const satisfies Tap;
