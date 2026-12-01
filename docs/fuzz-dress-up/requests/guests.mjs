/**
 * The 6 guests who come to stay: each asks for the guest room done up its
 * own way, with 3 wishes for the room where a request has 3 for a look.
 */

/**
 * @import { Look } from "../art/look.mjs"
 * @import { Spot } from "../art/room-plan.mjs"
 * @import { Style } from "../art/wardrobe.mjs"
 */

import { ROOM_THING } from "../art/room.mjs";
import { lookOf } from "./requests.mjs";

/**
 * @typedef {{ask: "spot", spot: Spot}
 *   | {ask: "bare", spot: Spot}
 *   | {ask: "thing", id: string}
 *   | {ask: "style", style: Style, count: number}
 *   | {ask: "noStyle", style: Style}
 *   | {ask: "dye", dye: string, count: number}
 *   | {ask: "sameDye", spots: [Spot, Spot]}
 *   | {ask: "full"}} RoomAsk What a wish for a room asks.
 */

/**
 * @typedef {RoomAsk & {kind: "room", words: string}} RoomWish A wish for a
 *   room, with the words its chip reads.
 */

/**
 * @typedef {object} Guest A fuzzball who comes to stay.
 * @property {string} id
 * @property {string} name
 * @property {string} says
 * @property {Look} arrives
 * @property {[RoomWish, RoomWish, RoomWish]} wishes
 * @property {string} gift The room thing a first star brings, as `room:<id>`.
 * @property {string} thanks
 */

/** What a wish calls a thing in each spot. */
const IN_SPOT = {
  walls: "Walls",
  floor: "A floor",
  rug: "A rug",
  window: "A window",
  hanging: "Something on the wall",
  big: "Some furniture",
  corner: "Something in the corner",
  above: "Something overhead",
};

/** What a wish calls each spot left bare. */
const BARE_SPOT = {
  walls: "No walls",
  floor: "No floor",
  rug: "No rug",
  window: "No window",
  hanging: "Nothing on the wall",
  big: "No furniture",
  corner: "Nothing in the corner",
  above: "Nothing overhead",
};

/**
 * Writes the words of a wish for a room.
 *
 * @param {RoomAsk} ask
 * @returns {string}
 */
function wordsOf(ask) {
  switch (ask.ask) {
    case "spot":
      return IN_SPOT[ask.spot];
    case "bare":
      return BARE_SPOT[ask.spot];
    case "thing": {
      const name = ROOM_THING[ask.id].name.toLowerCase();
      return `${/^[aeiou]/.test(name) ? "An" : "A"} ${name}`;
    }
    case "style":
      return ask.count === 1
        ? `Something ${ask.style}`
        : `${ask.count} ${ask.style} things`;
    case "noStyle":
      return `Nothing ${ask.style}`;
    case "dye":
      return ask.count === 1
        ? `Something ${ask.dye}`
        : `${ask.count} ${ask.dye} things`;
    case "sameDye":
      return `${IN_SPOT[ask.spots[0]].replace(/^A /, "")} and ${IN_SPOT[ask.spots[1]].replace(/^A /, "").toLowerCase()} in one color`;
    case "full":
      return "Something in every spot";
  }
}

/**
 * Makes a wish for a room from what it asks.
 *
 * @param {RoomAsk} ask
 * @returns {RoomWish}
 */
const wish = (ask) => ({ kind: "room", words: wordsOf(ask), ...ask });

/** @type {Guest[]} */
export const GUESTS = [
  {
    id: "first-guest",
    name: "First guest",
    says: "I'm staying the night. A bed, a rug, and a window to look out of. That's all I ask.",
    arrives: lookOf({ cut: "curly", dye: "teal", hat: "nightcap" }),
    wishes: [
      wish({ ask: "thing", id: "bed" }),
      wish({ ask: "spot", spot: "rug" }),
      wish({ ask: "spot", spot: "window" }),
    ],
    gift: "room:flowerRug",
    thanks: "I slept like a ball of wool. I wove you this. Well, Liana did.",
  },
  {
    id: "tea-for-two",
    name: "Tea for two",
    says: "I only came for tea. A tea table, 2 garden things, and a clock, so I know when it's 4.",
    arrives: lookOf({
      cut: "topknot",
      dye: "lime",
      hat: "flowerCrown",
      neck: "pearls",
    }),
    wishes: [
      wish({ ask: "thing", id: "teaTable" }),
      wish({ ask: "style", style: "garden", count: 2 }),
      wish({ ask: "thing", id: "clock" }),
    ],
    gift: "room:rockingHorse",
    thanks: "Lovely. Liana wove you a horse. It rocks. I checked.",
  },
  {
    id: "team-colors",
    name: "Team colors",
    says: "My team plays in blue. 2 sporty things, 2 blue things, and nothing fancy. We're not that kind of team.",
    arrives: lookOf({
      cut: "spiky",
      dye: "blue",
      hat: "sweatband",
      neck: "medal",
    }),
    wishes: [
      wish({ ask: "style", style: "sporty", count: 2 }),
      wish({ ask: "dye", dye: "blue", count: 2 }),
      wish({ ask: "noStyle", style: "fancy" }),
    ],
    gift: "room:goal",
    thanks: "Go team! Liana wove us a spare goal. Don't ask.",
  },
  {
    id: "stargazer",
    name: "Stargazer",
    says: "I sleep all day and watch the sky all night. 3 starry things, a window, and walls to match the rug.",
    arrives: lookOf({
      cut: "star",
      dye: "violet",
      glasses: "starSpecs",
      clingers: ["star", "moon"],
    }),
    wishes: [
      wish({ ask: "style", style: "starry", count: 3 }),
      wish({ ask: "spot", spot: "window" }),
      wish({ ask: "sameDye", spots: ["walls", "rug"] }),
    ],
    gift: "room:telescope",
    thanks: "I counted them all. Liana wove you a telescope. Mine is bigger.",
  },
  {
    id: "a-fright-night",
    name: "A fright night",
    says: "Boo. Make it spooky. But I scare easily, so make it cozy too. And nothing hanging over my head.",
    arrives: lookOf({
      cut: "shaggy",
      dye: "lint",
      charge: 2,
      hat: "witchHat",
      face: "fangs",
    }),
    wishes: [
      wish({ ask: "style", style: "spooky", count: 2 }),
      wish({ ask: "style", style: "cozy", count: 2 }),
      wish({ ask: "bare", spot: "above" }),
    ],
    gift: "room:wardrobe",
    thanks: "I only screamed twice. Liana wove you a wardrobe. It creaks.",
  },
  {
    id: "the-grand-tour",
    name: "The grand tour",
    says: "I've heard about this house. Something in every spot, 4 fancy things, and a loom. It is the House of Loom.",
    arrives: lookOf({
      cut: "swirl",
      dye: "gold",
      hat: "topHat",
      glasses: "monocle",
      neck: "bowTie",
    }),
    wishes: [
      wish({ ask: "full" }),
      wish({ ask: "style", style: "fancy", count: 4 }),
      wish({ ask: "thing", id: "loom" }),
    ],
    gift: "room:chandelier",
    thanks:
      "Splendid. Liana wove what every great house needs. Mind your head.",
  },
];
