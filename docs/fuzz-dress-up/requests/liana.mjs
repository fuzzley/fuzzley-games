/**
 * What Liana, the fuzzball who keeps the house and weaves its gifts, says:
 * her hello, as she welcomes a new player, and on the house card.
 */

/**
 * @typedef {object} Progress How far a game has come.
 * @property {number} stars The stars earned from requests and guests.
 * @property {number} seen How many requests and guests have a star.
 * @property {number} visitors How many requests and guests there are.
 * @property {string} [woven] The name of a gift woven since the house card
 *   was last open.
 */

/** Liana's lines: her hello, which her welcome says, and one for each state of a game on the house card. */
export const LIANA_SAYS = {
  hello: "Hi, I'm Liana. Welcome to my house!",
  rooms: "Tap any room to go in.",
  woven: (/** @type {string} */ gift) => `New off my loom: ${gift}. Try it!`,
  waiting: "Someone's at the front door.",
  seen: "Everyone has a star. Can you grant every wish?",
  all: "Every wish granted! The house is yours.",
};

/**
 * Returns the line Liana greets a player with on the house card: until a
 * star, how to go into a room, as her welcome has said hello.
 *
 * @param {Progress} progress
 * @returns {string}
 */
export function lianaSays({ stars, seen, visitors, woven }) {
  if (woven) return LIANA_SAYS.woven(woven.toLowerCase());
  if (!stars) return LIANA_SAYS.rooms;
  if (seen < visitors) return LIANA_SAYS.waiting;
  return stars < visitors * 3 ? LIANA_SAYS.seen : LIANA_SAYS.all;
}
