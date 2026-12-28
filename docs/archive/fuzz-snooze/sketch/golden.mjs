/**
 * Records games of the sketch, for a build of the rules to be held to.
 *
 * Run it as `node sketch/golden.mjs <folder>`. It writes 7 files there: a whole
 * game for each bot at each speed, such as `new-slow.json`, and `figures.json`,
 * what each bot came to in 20 games at each speed.
 */

/** @import { Event, Game, Input } from "./engine.mjs" */
/** @import { Player, Result } from "./bots.mjs" */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tidy } from "../tidy.mjs";
import { PLAYERS, bot, diceOf, play } from "./bots.mjs";
import { SLOW, fullStatic, newGame, step } from "./engine.mjs";

/** @typedef {"normal" | "slow"} Speed */

/** @type {Readonly<Record<Speed, number>>} The speeds a game is played at. */
const SPEEDS = { normal: 1, slow: SLOW };

/**
 * @type {readonly {player: string, speed: Speed, seed: number}[]} The whole
 *   games, whose seeds were picked for how often you jolt in so short a game.
 */
const WHOLE = [
  { player: "New", speed: "normal", seed: 77 },
  { player: "Casual", speed: "normal", seed: 67 },
  { player: "Steady", speed: "normal", seed: 69 },
  { player: "New", speed: "slow", seed: 44 },
  { player: "Casual", speed: "slow", seed: 9 },
  { player: "Steady", speed: "slow", seed: 92 },
];

/** The steps nothing is held for before a whole game's first press. */
const IDLE = 60;

/** How often Jolt is pressed too soon in a whole game, in steps. */
const HASTY = 1200;

/** How many games each bot's figures are for at each speed, with seeds from 1. */
const GAMES = 20;

/** The most minutes of a game the figures are for, which no bot has needed. */
const MINUTES = 40;

/** @type {readonly Exclude<keyof Result, "ended">[]} What the figures give of a game. */
const FIGURES = [
  "wave",
  "steps",
  "score",
  "drowsy",
  "jolts",
  "joltWakes",
  "landed",
  "pushed",
  "woken",
  "sparks",
  "met",
];

/**
 * @typedef {object} Mark How a game stood as a flock came or as it ended, and what led to it.
 * @property {number} wave
 * @property {number} step
 * @property {number} score
 * @property {number} x Where you were.
 * @property {number} static The steps of sliding your static held.
 * @property {number} draws How many times the dice had been rolled.
 * @property {string} presses What was held in each step since the last mark: see {@link runsOf}.
 *   The second mark's begin with the `IDLE` steps before the game starts, which its `step`
 *   leaves out.
 * @property {string} events What happened since the last mark, each event as {@link wordOf} puts it.
 * @property {string} digest The digest of those events' places, as {@link digestOf} takes it.
 */

/**
 * Returns what a bot holds in a step when it has only the keys to slide with.
 *
 * It stays where it is once a step at the full slide would bring it no nearer.
 *
 * @param {Input} input What it would do with a finger.
 * @param {Game} game
 * @returns {Input}
 */
function onKeys({ goTo, move, spark, jolt }, game) {
  const { slide, step: seconds } = game.rules;
  const gap = goTo === undefined ? 0 : goTo - game.you.x;
  const near = Math.abs(gap) <= (slide * seconds) / 2;
  return { move: near ? move : Math.sign(gap), spark, jolt };
}

/**
 * Returns the keys held in a step as letters, or `-` for none.
 *
 * @param {Input} input
 * @returns {string} `l` or `r` for a slide, `s` for spark and `j` for jolt, in that order.
 */
function lettersOf({ move, spark, jolt }) {
  const way = move < 0 ? "l" : move > 0 ? "r" : "";
  return way + (spark ? "s" : "") + (jolt ? "j" : "") || "-";
}

/**
 * Packs the keys held in each step into runs, such as `rs12 s3` for 12 steps
 * of right and spark and then 3 of spark.
 *
 * @param {readonly string[]} held Each step's letters.
 * @returns {string}
 */
function runsOf(held) {
  /** @type {{letters: string, steps: number}[]} */
  const runs = [];
  for (const letters of held) {
    const last = runs.at(-1);
    if (last?.letters === letters) last.steps += 1;
    else runs.push({ letters, steps: 1 });
  }
  return runs.map(({ letters, steps }) => letters + steps).join(" ");
}

/**
 * Packs an event into a word: its step, kind, x, y, sleeper, count, by, from x
 * and from y, between commas.
 *
 * Places are to a hundredth of a width. After the kind, what is 0 or null is
 * left empty, and so are the commas after the last that isn't.
 *
 * @param {Event} event
 * @returns {string}
 */
function wordOf({ step, kind, x, y, sleeper, count, by, fromX, fromY }) {
  /** @type {(place: number) => number} */
  const short = (place) => Math.round(place * 100) / 100;
  const rest = [
    short(x),
    short(y),
    sleeper,
    count,
    by,
    short(fromX),
    short(fromY),
  ];
  const parts = [step, kind, ...rest.map((part) => part || "")];
  return parts.join(",").replace(/,+$/, "");
}

/**
 * Digests the places of events, so that a difference in the last bit of one
 * shows.
 *
 * It is the first 8 hex digits of the SHA-256 of their JSON: a list of [x, y,
 * from x, from y] for each event, unrounded, with 0 for a place it lacks.
 *
 * @param {readonly Event[]} events
 * @returns {string}
 */
function digestOf(events) {
  const places = events.map(({ x, y, fromX, fromY }) => [x, y, fromX, fromY]);
  const hash = createHash("sha256").update(JSON.stringify(places));
  return hash.digest("hex").slice(0, 8);
}

/**
 * Plays a bot through a whole game with the keys alone.
 *
 * A key slides you at one pace, so here every bot slides at the full one. It
 * also does what no bot would, and what should come to nothing: it waits before
 * its first press, and now and then presses Jolt before its static is full.
 *
 * @param {Player} player
 * @param {number} seed
 * @param {number} speed
 * @returns {Mark[]} One for each flock that came, the first with nothing pressed, and one for
 *   the game's end.
 */
function record(player, seed, speed) {
  const game = newGame(seed, { speed });
  const act = bot({ ...player, pace: 1 }, diceOf(seed));
  /** @type {Mark[]} */
  const marks = [];
  /** @type {string[]} */
  let held = [];
  let told = 0;
  const mark = () => {
    const events = game.events.slice(told);
    marks.push({
      wave: game.wave,
      step: game.steps,
      score: game.score,
      x: game.you.x,
      static: game.you.static,
      draws: game.draws,
      presses: runsOf(held),
      events: events.map(wordOf).join(" "),
      digest: digestOf(events),
    });
    held = [];
    told = game.events.length;
  };
  /** @type {(input: Input) => void} */
  const hold = (input) => {
    held.push(lettersOf(input));
    step(game, input);
  };
  mark();
  for (let steps = 0; steps < IDLE; steps++) {
    hold({ move: 0, spark: false, jolt: false });
  }
  while (!game.over) {
    const wave = game.wave;
    const input = onKeys(act(game), game);
    // This step's slide can add 1 to your static before the jolt is tried.
    const short = game.you.static < fullStatic(game.rules) - 1;
    const hasty = game.steps > 0 && game.steps % HASTY === 0 && short;
    hold({ ...input, jolt: input.jolt || hasty });
    if (game.wave !== wave || game.over) mark();
  }
  return marks;
}

/**
 * Returns what a bot's games came to at a speed, a row for each seed.
 *
 * @param {Player} player
 * @param {number} speed
 * @returns {number[][]}
 */
function rowsOf(player, speed) {
  return Array.from({ length: GAMES }, (_, game) => {
    const seed = game + 1;
    const result = play(player, seed, { speed }, MINUTES);
    if (!result.ended) {
      throw new Error(
        `${player.name}'s game from seed ${seed} at speed ${speed} ran past ${MINUTES} minutes`,
      );
    }
    return [seed, ...FIGURES.map((figure) => result[figure])];
  });
}

/**
 * Writes a file of JSON.
 *
 * @param {string} path
 * @param {object} content
 * @returns {Promise<void>}
 */
async function write(path, content) {
  writeFileSync(path, await tidy(JSON.stringify(content), path));
}

const folder = process.argv[2];
if (!folder) throw new Error("Usage: node sketch/golden.mjs <folder>");
mkdirSync(folder, { recursive: true });

for (const { player: name, speed, seed } of WHOLE) {
  const player = PLAYERS.find((other) => other.name === name);
  if (!player) throw new Error(`No bot is called ${name}`);
  const marks = record(player, seed, SPEEDS[speed]);
  const file = `${name.toLowerCase()}-${speed}.json`;
  await write(join(folder, file), { player: name, speed, seed, marks });
}

await write(join(folder, "figures.json"), {
  minutes: MINUTES,
  columns: ["seed", ...FIGURES],
  ...Object.fromEntries(
    Object.entries(SPEEDS).map(([name, speed]) => [
      name,
      Object.fromEntries(
        PLAYERS.map((player) => [player.name, rowsOf(player, speed)]),
      ),
    ]),
  ),
});
