// What Liana, the fuzzball who keeps the house and weaves its gifts, says
// on the house card: one line, for how far a game has come.

import { MOST_STARS } from "@fz/dress-up/rules/wishes";
import type { Progress } from "../game/game";
import { VISITS, starsOf } from "./visits";

/** Liana's lines, each for one state of a game: hello, a gift woven, someone waiting, every visit with a star, and every wish granted. */
export const LIANA_SAYS = {
  hello: "Hi, I'm Liana. Welcome to my house!",
  woven: (gift: string): string => `New off my loom: ${gift}. Try it!`,
  waiting: "Someone's at the front door.",
  seen: "Everyone has a star. Can you grant every wish?",
  all: "Every wish granted! The house is yours.",
} as const;

/**
 * Returns the line Liana greets a player with, for a game's progress: the
 * gift woven since she last spoke, by its name in small letters; hello, until a visit
 * gives a star; that someone is at the front door, while a request or a
 * guest has none; then, once every one has a star, whether every wish is
 * granted.
 */
export function lianaSays({ stars, woven }: Progress): string {
  if (woven !== undefined) return LIANA_SAYS.woven(woven.name.toLowerCase());
  const given = VISITS.map(({ data }) => starsOf(stars, data));
  if (given.every((each) => each === 0)) return LIANA_SAYS.hello;
  if (given.includes(0)) return LIANA_SAYS.waiting;
  return given.every((each) => each === MOST_STARS)
    ? LIANA_SAYS.all
    : LIANA_SAYS.seen;
}
