/**
 * Plays thousands of games with the bots and writes what they came to, as
 * `results.json` and `results.md` beside this script.
 *
 * Run it as `node sketch/report.mjs`. It plays on half the machine's cores, for
 * about a minute where that is 12.
 */

/** @import { Rules } from "./engine.mjs" */
/** @import { Player, Result } from "./bots.mjs" */
/** @import { Batch } from "./crew.mjs" */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FLOCKS } from "../levels/flocks.mjs";
import { tidy } from "../tidy.mjs";
import { PLAYERS } from "./bots.mjs";
import { HANDS, hire } from "./crew.mjs";
import { RULES, SLOW, sinkOfFlock } from "./engine.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** How many games each bot plays of the design, of each rule tried and of each flock. */
const GAMES = 300;
const TRIED = 120;
const FLOCK_GAMES = 40;

/** The most minutes a game is played, and one of a single flock. */
const MINUTES = 40;
const FLOCK_MINUTES = 10;

/** The first game's seed, the same for every bot and rule, each later game's being 1 more. */
const FIRST_SEED = 1000;

/** How many games one process plays before it takes more, few enough that all end together. */
const BATCH = 10;

const crew = hire();

/**
 * Returns the value a share of the way up a list of numbers.
 *
 * @param {number[]} values
 * @param {number} share From 0 to 1.
 * @returns {number}
 */
function at(values, share) {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0
  );
}

/**
 * Returns the mean of a list of numbers.
 *
 * @param {number[]} values
 * @returns {number}
 */
function mean(values) {
  return (
    values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
  );
}

/**
 * Plays a bot through a number of games, in batches the crew shares out.
 *
 * @param {Player} player
 * @param {number} games
 * @param {Partial<Rules>} rules
 * @param {Pick<Batch, "minutes" | "waves">} [most] The most to play of each.
 * @returns {Promise<Result[]>} What each came to, in the order of their seeds.
 */
async function play(player, games, rules, most = { minutes: MINUTES }) {
  const batches = [];
  for (let from = 0; from < games; from += BATCH) {
    batches.push(
      crew.play({
        player,
        seed: FIRST_SEED + from,
        games: Math.min(BATCH, games - from),
        rules,
        ...most,
      }),
    );
  }
  return (await Promise.all(batches)).flat();
}

/**
 * @typedef {object} Summary A bot's games in the numbers the report shows.
 * @property {number} waveLow The wave 1 game in 10 ended by.
 * @property {number} wave The wave the middle game ended in.
 * @property {number} waveHigh The wave 1 game in 10 got past.
 * @property {number} minutes
 * @property {number} score
 * @property {number} drowsy
 * @property {number} jolts
 * @property {number} perJolt How many a jolt woke.
 * @property {number} landed
 * @property {number} pushed
 * @property {number} hits The share of sparks that met a sleepyhead, in percent.
 * @property {number} lowest
 * @property {number} unended How many games the time ran out on.
 */

/**
 * Sums up a bot's games in the numbers the report shows.
 *
 * @param {Result[]} results
 * @returns {Summary}
 */
function sum(results) {
  const jolts = mean(results.map((result) => result.jolts));
  return {
    waveLow: at(
      results.map((result) => result.wave),
      0.1,
    ),
    wave: at(
      results.map((result) => result.wave),
      0.5,
    ),
    waveHigh: at(
      results.map((result) => result.wave),
      0.9,
    ),
    minutes: Number(
      at(
        results.map((result) => (result.steps * RULES.step) / 60),
        0.5,
      ).toFixed(1),
    ),
    score: at(
      results.map((result) => result.score),
      0.5,
    ),
    drowsy: Number(mean(results.map((result) => result.drowsy)).toFixed(1)),
    jolts: Number(jolts.toFixed(1)),
    perJolt: Number(
      (
        mean(results.map((result) => result.joltWakes)) / Math.max(0.01, jolts)
      ).toFixed(1),
    ),
    landed: Number(mean(results.map((result) => result.landed)).toFixed(1)),
    pushed: Number(mean(results.map((result) => result.pushed)).toFixed(1)),
    hits: Math.round(
      (100 * mean(results.map((result) => result.met))) /
        mean(results.map((result) => result.sparks)),
    ),
    lowest: Number(mean(results.map((result) => result.lowest)).toFixed(1)),
    unended: results.filter((result) => !result.ended).length,
  };
}

/** @type {[string, Partial<Rules>][]} */
const TRIALS = [
  ["2 sparks in the air at once", { sparksUp: 2 }],
  ["3 sparks in the air at once", { sparksUp: 3 }],
  ["No jolt at all", { staticTime: 1e9 }],
  ["Static full after 8 s of sliding", { staticTime: 8 }],
  ["Static full after 18 s of sliding", { staticTime: 18 }],
  ["Being drowsy takes half your static", { drowsyLoss: 0.5 }],
  ["Being drowsy takes none of your static", { drowsyLoss: 0 }],
  ["Drowsy for 0.8 s", { drowsyTime: 0.8 }],
  ["Drowsy for 1.8 s", { drowsyTime: 1.8 }],
  ["Sleepyheads stay on the rug from wave to wave", { rugCarries: true }],
  ["A push of 0.4 s wakes one on the rug", { pushTime: 0.4 }],
  ["A push of 1.6 s wakes one on the rug", { pushTime: 1.6 }],
  ["Sinkers that pull nothing", { sinkerBoost: 0 }],
  ["Sinkers that each pull 50% faster", { sinkerBoost: 0.5 }],
  ["A flock twice as fast when 1 is left", { hurryWhenFew: 1 }],
  ["A yawn freezes you for 1.2 s, as a stun would", { drowsySlide: 0 }],
  ["The last 3 of a flock stay where they are", { lastFew: 0 }],
  ["3 yawns or bumps end the game", { lives: 3 }],
  ["5 yawns or bumps end the game", { lives: 5 }],
  ["No yawns and no tumblers", { calm: true }],
  ["Speed set to Slow", { speed: SLOW }],
];

const started = Date.now();

const designed = PLAYERS.map(async (player) => {
  const results = await play(player, GAMES, {});
  /** @type {Record<number, number>} */
  const endsAt = {};
  for (const result of results)
    endsAt[result.wave] = (endsAt[result.wave] ?? 0) + 1;
  return { player: player.name, ...sum(results), endsAt };
});

const flown = FLOCKS.map(async (flock, index) => {
  const wave = index + 1;
  let sparks = 0;
  let count = 0;
  for (const row of flock.rows) {
    for (const letter of row) {
      if (letter === ".") continue;
      count += 1;
      sparks += letter === "d" ? 2 : 1;
    }
  }
  const lands = (RULES.startY - RULES.landY) / sinkOfFlock(RULES, wave, sparks);
  const takes = await Promise.all(
    PLAYERS.map(async (player) => {
      // A flock that all but stands still, for the time it takes to wake.
      const results = await play(
        player,
        FLOCK_GAMES,
        { firstWave: wave, landTime: 4000 },
        { minutes: FLOCK_MINUTES, waves: 1 },
      );
      const middle = at(
        results.map((result) => result.steps),
        0.5,
      );
      return Math.round(middle * RULES.step - RULES.waveGap);
    }),
  );
  return {
    wave,
    name: flock.name,
    count,
    sparks,
    lands: Math.round(lands),
    takes,
  };
});

const tried = TRIALS.map(async ([name, rules]) => ({
  name,
  rules,
  players: await Promise.all(
    PLAYERS.map(async (player) => sum(await play(player, TRIED, rules))),
  ),
}));

const design = await Promise.all(designed);
const flocks = await Promise.all(flown);
const trials = await Promise.all(tried);
crew.dismiss();

const seconds = Math.round((Date.now() - started) / 1000);
const results = {
  games: GAMES,
  tried: TRIED,
  seconds,
  rules: RULES,
  players: PLAYERS,
  design,
  flocks,
  trials,
};

/**
 * Lays rows out as a Markdown table.
 *
 * @param {string[]} head
 * @param {(string | number)[][]} rows
 * @returns {string}
 */
function table(head, rows) {
  return [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n");
}

const md = `# What the sketch measured

Written by \`node sketch/report.mjs\`, which took ${seconds} seconds in ${HANDS} processes. Each bot played ${GAMES} games of the design and ${TRIED} of each rule tried, up to ${MINUTES} minutes a game. The bots are in [bots.mjs](bots.mjs) and the rules in [engine.mjs](engine.mjs).

The bots are not people. They show how one rule compares with another, not how long a person will last.

## The design

"Wave" is the wave a game ended in: the middle game, then 1 game in 10 at each end. "Lowest" is how near the rug a flock came before it was all awake, on average, in widths. A flock starts ${(RULES.startY - RULES.landY).toFixed(1)} widths up.

${table(
  [
    "Player",
    "Wave",
    "1 in 10 below",
    "1 in 10 above",
    "Minutes",
    "Score",
    "Drowsy",
    "Jolts",
    "Woken a jolt",
    "Tumblers landed",
    "Pushed awake",
    "Sparks that met a sleepyhead",
    "Lowest",
  ],
  design.map((row) => [
    row.player,
    row.wave,
    row.waveLow,
    row.waveHigh,
    row.minutes,
    row.score.toLocaleString("en-US"),
    row.drowsy,
    row.jolts,
    row.perJolt,
    row.landed,
    row.pushed,
    `${row.hits}%`,
    row.lowest,
  ]),
)}

## Each flock

"Lands in" is how long the flock takes to reach the rug at its own wave if no sleepyhead is woken and no sinker pulls. The last 3 columns are how long each bot took to wake it with the sinking turned off, so they are slower than in a game, where a nearer flock is quicker to reach.

${table(
  [
    "Wave",
    "Flock",
    "Sleepyheads",
    "Sparks",
    "Lands in, s",
    "New, s",
    "Casual, s",
    "Steady, s",
  ],
  flocks.map((row) => [
    row.wave,
    row.name,
    row.count,
    row.sparks,
    row.lands,
    ...row.takes,
  ]),
)}

## Where games ended

The share of each bot's ${GAMES} games that ended in a wave.

${table(
  ["Wave", ...PLAYERS.map((player) => player.name)],
  [...new Set(design.flatMap((row) => Object.keys(row.endsAt).map(Number)))]
    .sort((a, b) => a - b)
    .map((wave) => [
      wave,
      ...design.map(
        (row) => `${Math.round((100 * (row.endsAt[wave] ?? 0)) / GAMES)}%`,
      ),
    ]),
)}

## Rules tried against the design

Each row changes one rule and leaves the rest. A cell is the wave the middle game ended in, and its minutes.

${table(
  ["Rule", ...PLAYERS.map((player) => player.name), "Drowsy", "Jolts"],
  [
    [
      "The design",
      ...design.map((row) => `${row.wave}, ${row.minutes} min`),
      design.map((row) => row.drowsy).join(" / "),
      design.map((row) => row.jolts).join(" / "),
    ],
    ...trials.map((trial) => [
      trial.name,
      ...trial.players.map(
        (row) =>
          `${row.wave}, ${row.minutes} min${row.unended ? ` (${row.unended} unended)` : ""}`,
      ),
      trial.players.map((row) => row.drowsy).join(" / "),
      trial.players.map((row) => row.jolts).join(" / "),
    ]),
  ],
)}

## The bots

${table(
  [
    "Bot",
    "Looks every",
    "Lines up within",
    "Allows for the swing",
    "Slides at",
    "Notices what is coming",
    "Notices it this long ahead",
    "Stands idle",
    "Sparks",
    "Jolts at",
    "Goes for sinkers",
  ],
  PLAYERS.map((player) => [
    player.name,
    `${player.think} s`,
    `${player.aim} widths`,
    `${Math.round(100 * player.lead)}%`,
    `${Math.round(100 * player.pace)}% of full`,
    `${Math.round(100 * player.sees)}%`,
    `${player.ahead} s`,
    `${Math.round(100 * player.idle)}% of looks`,
    player.lines === 0
      ? "All the time"
      : `Within ${player.lines} widths of a line`,
    `${player.joltAt} or more`,
    player.knows ? "Yes" : "No",
  ]),
)}
`;

writeFileSync(
  join(here, "results.json"),
  await tidy(JSON.stringify(results), "results.json"),
);
writeFileSync(join(here, "results.md"), await tidy(md, "results.md"));
console.log(`wrote results.json and results.md in ${seconds} s`);
