/**
 * Holds every word the design gives a player to read or hear, once, so the
 * mocks, the page to play and the design's own tables all show the same ones.
 */

/** @import { Kind } from "./levels/flocks.mjs" */

/** The game's name. */
export const NAME = "Fuzz Snooze";

/** The line on the game's card on the site. */
export const BLURB = "Wake the sleepyheads before they land on your rug.";

/** The line a search engine shows. */
export const META =
  "A gentle arcade game with fuzzballs, free in your browser. Wake the sleeping flock with sparks of static before it lands on your rug.";

/** The labels that stand on the screen: buttons, readouts and headings. */
export const LABELS = /** @type {const} */ ({
  pause: "Pause",
  menu: "Menu",
  jolt: "Jolt",
  close: "Close",
  score: "Score",
  wave: "Wave",
  best: "Best",
  strip: "Drag to slide",
  settings: "Settings",
  help: "How to play",
  kinds: "Sleepyheads",
  keys: "Keys",
  touch: "Touch",
});

/** The top of How to play: the goal, what you do, what the game does back, how it ends. */
export const HELP_TOP =
  "Wake the sleepyheads before they land on your rug. Slide under them and send up sparks. A spark wakes the first sleepyhead it hits. A Deep sleeper takes 2 sparks. When the whole flock is awake, the next wave comes. If a sleepyhead in the flock reaches your rug, the game is over.";

/**
 * @typedef {object} Section A detail section of How to play.
 * @property {string} lead Its bold lead-in.
 * @property {string} words
 */

/** @type {readonly Section[]} */
export const HELP_SECTIONS = [
  {
    lead: "Static.",
    words:
      "Sliding builds static, and your fur stands up. When your static is full, press Jolt. A jolt wakes the first sleepyhead above you and every sleepyhead of the same kind that touches it. Each of them scores double.",
  },
  {
    lead: "Yawns.",
    words:
      "If a yawn reaches you, you get drowsy for a moment. You slow down, your sparks stop and you lose your static. A spark pops a yawn.",
  },
  {
    lead: "The last 3.",
    words:
      "The last 3 sleepyheads of a flock roll out one after another. If you wake a sleepyhead in the air, it scores 100.",
  },
];

/** The last section of How to play, whose numbers are set out as a table: what scores, then how much. */
export const HELP_SCORE = {
  lead: "Score.",
  words: "The higher a sleepyhead is when you wake it, the more it scores.",
  rows: /** @type {const} */ ([
    ["A sleepyhead", "10 to 50"],
    ["A Deep sleeper", "Double"],
    ["With a jolt", "Double"],
    ["In the air", "100"],
    ["On your rug", "Always 10"],
    ["A cleared wave", "100 for each wave so far"],
  ]),
};

/** The controls table: what you do, then the keys, then the touch. */
export const CONTROLS = /** @type {const} */ ([
  ["Slide", "← → or A D", "Drag"],
  ["Spark", "Hold Space", "Touch and hold"],
  ["Jolt", "X or ↑", "Jolt"],
  ["Pause", "P or Esc", "Pause"],
]);

/** The keys shown beside the sky on a wide screen: the key, then what it does. */
export const KEY_HINTS = /** @type {const} */ ([
  ["← →", "Slide"],
  ["Space", "Spark"],
  ["X", "Jolt"],
  ["P", "Pause"],
]);

/**
 * @typedef {object} KindWords A kind of sleepyhead in the catalog.
 * @property {Kind} kind
 * @property {string} name
 * @property {string} does
 * @property {number} wave The wave it first comes in.
 */

/** @type {readonly KindWords[]} */
export const KIND_WORDS = [
  { kind: "s", name: "Light sleeper", does: "Wakes with 1 spark.", wave: 1 },
  {
    kind: "y",
    name: "Yawner",
    does: "Sends down yawns. Wakes with 1 spark.",
    wave: 2,
  },
  {
    kind: "d",
    name: "Deep sleeper",
    does: "Wakes with 2 sparks, and scores double.",
    wave: 3,
  },
  {
    kind: "t",
    name: "Tumbler",
    does: "Rolls out of the flock and lands on your rug. Push it to wake it.",
    wave: 4,
  },
  {
    kind: "k",
    name: "Sinker",
    does: "Pulls the flock down faster until you wake it.",
    wave: 6,
  },
];

/**
 * @typedef {object} SettingWords A setting, with the choice it starts at.
 * @property {string} name
 * @property {readonly string[]} options The first is the one it starts at.
 * @property {string} under The line under it, or nothing where the name says it.
 */

/** @type {readonly SettingWords[]} */
export const SETTINGS = [
  { name: "Play sounds", options: ["On", "Off"], under: "" },
  {
    name: "Speed",
    options: ["Normal", "Slow"],
    under:
      "On Slow, the sleepyheads move at 3/4 speed. Changing this starts a new game.",
  },
  {
    name: "Touch controls",
    options: ["Drag", "Buttons", "Tap"],
    under:
      "Buttons shows a left and a right button. Tap slides you to where you tap.",
  },
  {
    name: "Always spark",
    options: ["Off", "On"],
    under: "Sparks fly on their own.",
  },
  {
    name: "Drag speed",
    options: ["Normal", "Slow", "Fast"],
    under:
      "Slow moves you half as far as your finger. Fast moves you 1.5 times as far.",
  },
  {
    name: "Less motion",
    options: ["Off", "On"],
    under:
      "The sky doesn't shake and you don't lean. A woken sleepyhead floats straight up and leaves less fluff.",
  },
];

/**
 * @typedef {object} CardWords A card laid over the sky.
 * @property {string} title
 * @property {readonly string[]} lines
 * @property {readonly string[]} buttons The first is the one to press.
 */

/**
 * Returns the lines of the card at the end of a game.
 *
 * @param {number} wave
 * @param {number} score
 * @returns {readonly string[]}
 */
export function overLines(wave, score) {
  return [
    `A sleepyhead landed on wave ${wave}.`,
    `Score ${score.toLocaleString("en-US")}`,
  ];
}

/** The cards, with example numbers where a card shows a number. */
export const CARDS = /** @satisfies {Record<string, CardWords>} */ ({
  start: {
    title: NAME,
    lines: ["Wake the sleepyheads", "before they land on your rug."],
    buttons: ["Play", "How to play"],
  },
  paused: { title: "Paused", lines: [], buttons: ["Resume", "New game"] },
  over: {
    title: "Game over",
    lines: overLines(12, 16200),
    buttons: ["Try again"],
  },
  best: {
    title: "New best!",
    lines: overLines(12, 21350),
    buttons: ["Try again"],
  },
  newGame: {
    title: "Start a new game?",
    lines: ["You'll lose the game in progress."],
    buttons: ["New game", "Cancel"],
  },
});

/** The prompts under the sky, one for each way of playing. */
export const PROMPTS = {
  keys: "Press ← or → to start.",
  touch: "Drag to start.",
  ready: "Jolt ready",
  /**
   * @param {number} wave
   * @returns {string}
   */
  cleared: (wave) => `Wave ${wave} cleared!`,
  /**
   * @param {number} wave
   * @param {string} name The flock's name.
   * @returns {string}
   */
  wave: (wave, name) => `Wave ${wave}: ${name}`,
};

/** What a screen reader hears: states, not the action. */
export const SPOKEN = {
  board: `${NAME}, the sky. Left and Right: slide. Space: spark. X: jolt. P: pause.`,
  /**
   * @param {number} wave
   * @param {string} name The flock's name.
   * @param {number} count How many sleepyheads the flock has.
   * @returns {string}
   */
  wave: (wave, name, count) => `Wave ${wave}, ${name}. ${count} sleepyheads.`,
  ready: "Jolt ready.",
  drowsy: "Drowsy. Static lost.",
  low: "The flock is low.",
  /**
   * @param {number} wave
   * @param {number} score
   * @returns {string}
   */
  cleared: (wave, score) =>
    `Wave ${wave} cleared. Score ${score.toLocaleString("en-US")}.`,
  /**
   * @param {number} wave
   * @param {number} score
   * @returns {string}
   */
  paused: (wave, score) =>
    `Paused on wave ${wave}. Score ${score.toLocaleString("en-US")}. Press Enter to resume.`,
  /**
   * @param {number} wave
   * @param {number} score
   * @returns {string}
   */
  over: (wave, score) => `Game over. ${overLines(wave, score).join(" ")}.`,
};
