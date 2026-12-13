/**
 * Plays the rules with the bots, many games a question, and writes what they
 * measured to `results.md` and `results.json`.
 *
 * Run it as `node report.mjs`. It takes about 6 minutes, and says on the
 * error stream which question it is on.
 */

/**
 * @import { Rules, LockRecord } from './engine.mjs'
 * @import { Player, Tally } from './bots.mjs'
 */

import { writeFile } from "node:fs/promises";
import { CAREFUL, CASUAL, NEW, STEADY, playGame } from "./bots.mjs";
import { RULES, SHAPES, fallTime, newGame } from "./engine.mjs";
import { tidy } from "../tidy.mjs";

const GAMES = 200;
/** The steady player's games run long, so it plays fewer. */
const STEADY_GAMES = 80;
const LIMIT = 2500;
const ALL = SHAPES.map((s) => s.id);
const FOURS = ALL.filter((id) => id !== "stick-3" && id !== "elbow");
const NO_SHAKE = 1e9;

/** The familiar game the bots were tuned on, to compare against. */
const REFERENCE = {
  width: 10,
  height: 20,
  gravity: /** @type {const} */ ("rows"),
  shakeCost: NO_SHAKE,
  arrivals: [FOURS],
  dealer: /** @type {const} */ ("bag"),
};

/** Seconds a player of each sort takes over a clump when nothing hurries. */
const THINK = { new: 2.4, casual: 1.7, steady: 1.2, careful: 1.2 };

/**
 * @typedef {object} Measure What a set of games came to.
 * @property {number} rows Median rows cleared.
 * @property {number} rowsLow The 10th percentile.
 * @property {number} rowsHigh The 90th percentile.
 * @property {number} clumps Median clumps played.
 * @property {number} level Median level reached.
 * @property {number} minutes Median length of a game, by the pace model.
 * @property {number} shakes Mean shakes a game.
 * @property {number[]} sizes Share of clears that took 1, 2, 3 and 4 rows.
 * @property {number} chains Chains for each 100 clears.
 * @property {number} longestChain
 * @property {number} looseShare Share of clears after which something fell
 *   differently than whole rows would.
 * @property {number} ended Share of games that ended before the limit.
 * @property {number} stickWait The longest wait for a stick of 4 in 95% of
 *   games, in clumps.
 */

/**
 * Returns the value a share of the way up a sorted copy of a list.
 *
 * @param {number[]} values
 * @param {number} share
 * @returns {number}
 */
function at(values, share) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
}

/**
 * Plays a set of games and measures them.
 *
 * @param {Partial<Rules>} rules
 * @param {Player} player
 * @param {number} [games]
 * @param {number} [limit]
 * @returns {Measure}
 */
function measure(rules, player, games = GAMES, limit = LIMIT) {
  if (player === STEADY) games = Math.min(games, STEADY_GAMES);
  /** @type {Tally[]} */
  const tallies = [];
  /** @type {number[]} */
  const minutes = [];
  /** @type {number[]} */
  const waits = [];
  const sizes = [0, 0, 0, 0];
  let clears = 0;
  let chains = 0;
  let longestChain = 0;
  let loose = 0;
  for (let seed = 1; seed <= games; seed++) {
    const game = newGame(rules, seed);
    let seconds = 0;
    let wait = 0;
    let longestWait = 0;
    let shape = game.active?.shape.id;
    /**
     * @param {typeof game} g
     * @param {LockRecord} record
     */
    const watch = (g, record) => {
      const fallSeconds =
        (record.dropped * fallTime(g.rules, record.levelBefore)) / 1000 + 0.5;
      seconds += Math.min(THINK[player.name], fallSeconds) + 0.15;
      if (shape === "stick-4") wait = 0;
      else longestWait = Math.max(longestWait, ++wait);
      shape = g.active?.shape.id;
      if (record.waves.length === 0) return;
      clears++;
      seconds += 0.45 * record.waves.length;
      sizes[Math.min(record.waves[0].rows.length, 4) - 1]++;
      if (record.waves.length > 1) chains++;
      longestChain = Math.max(longestChain, record.waves.length);
      const first = record.waves[0];
      const differs = first.falls.some((fall) =>
        fall.cells.some(
          (c) => fall.by !== first.rows.filter((r) => r > c.y).length,
        ),
      );
      if (differs) loose++;
    };
    tallies.push(playGame(game, player, seed * 7919, limit, watch));
    minutes.push(seconds / 60);
    waits.push(longestWait);
  }
  const rows = tallies.map((t) => t.rows);
  return {
    rows: at(rows, 0.5),
    rowsLow: at(rows, 0.1),
    rowsHigh: at(rows, 0.9),
    clumps: at(
      tallies.map((t) => t.clumps),
      0.5,
    ),
    level: at(
      tallies.map((t) => t.level),
      0.5,
    ),
    minutes: Math.round(at(minutes, 0.5) * 10) / 10,
    shakes:
      Math.round(
        (tallies.reduce((n, t) => n + t.shakes, 0) / tallies.length) * 10,
      ) / 10,
    sizes: sizes.map((n) => Math.round((100 * n) / Math.max(1, clears))),
    chains: Math.round((1000 * chains) / Math.max(1, clears)) / 10,
    longestChain,
    looseShare: Math.round((1000 * loose) / Math.max(1, clears)) / 10,
    ended: Math.round((100 * tallies.filter((t) => t.over).length) / games),
    stickWait: at(waits, 0.95),
  };
}

/**
 * Returns a Markdown table.
 *
 * @param {string[]} head
 * @param {(string | number)[][]} body
 * @returns {string}
 */
function table(head, body) {
  return [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...body.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n");
}

/** @type {Record<string, unknown>} */
const json = {};
/** @type {string[]} */
const out = [
  "# What the sketch measured",
  "",
  `Written by \`report.mjs\`, ${GAMES} games a line for the new and the casual`,
  `player and ${STEADY_GAMES} for the steady one, each to its end or to ${LIMIT}`,
  `clumps. "What a shake clears" plays ${GAMES} games for every player. The`,
  "players are the bots of `bots.mjs`. They were set on the familiar game first",
  "(10 columns, 20 rows, the 7 shapes of 4, whole rows falling, no shake) so",
  'that they last about as long there as people of each sort do. "Rows" is the',
  "median, with the 10th and 90th percentiles after it. Minutes come from a",
  "rough model of pace, so read them against each other and not against a",
  "clock.",
  "",
];

const players = [NEW, CASUAL, STEADY];

// 1. The players, on the familiar game and on this one.
console.error("1. The players, on the familiar game and on this one.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const [label, rules] of /** @type {[string, Partial<Rules>][]} */ ([
    ["The familiar game", REFERENCE],
    ["This design", {}],
    ["This design, no shake", { shakeCost: NO_SHAKE }],
  ])) {
    for (const player of players) {
      const m = measure(rules, player);
      kept[`${label} / ${player.name}`] = m;
      body.push([
        label,
        player.name,
        `${m.rows} (${m.rowsLow} to ${m.rowsHigh})`,
        m.level,
        m.clumps,
        m.minutes,
        m.shakes,
      ]);
    }
  }
  json.players = kept;
  out.push(
    "## The players",
    "",
    table(
      ["Rules", "Player", "Rows", "Level", "Clumps", "Minutes", "Shakes"],
      body,
    ),
    "",
  );
}

// 2. The board's size.
console.error("2. The board's size.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const width of [7, 8, 9, 10]) {
    for (const height of [12, 14, 16]) {
      const cells = [];
      for (const player of players) {
        const m = measure({ width, height }, player);
        kept[`${width}x${height} / ${player.name}`] = m;
        cells.push(`${m.rows}`, `${m.minutes}`);
        if (player === CASUAL) {
          cells.push(m.sizes.join(" / "));
        }
      }
      body.push([`${width} by ${height}`, ...cells]);
    }
  }
  json.boards = kept;
  out.push(
    "## The size of the board",
    "",
    "Every other rule as designed. Clears are the share that took 1, 2, 3 and",
    "4 rows, for the casual player.",
    "",
    table(
      [
        "Board",
        "New: rows",
        "min",
        "Casual: rows",
        "min",
        "Clears, %",
        "Steady: rows",
        "min",
      ],
      body,
    ),
    "",
  );
}

// 3. The shapes.
console.error("3. The shapes.");
{
  const sets = /** @type {[string, Partial<Rules>][]} */ ([
    ["As designed: 5 shapes, hooks at level 2, zigzags at level 3", {}],
    ["All 9 from the start", { arrivals: [ALL] }],
    ["The 7 shapes of 4 only", { arrivals: [FOURS] }],
    [
      "The 9 without the zigzags",
      { arrivals: [ALL.filter((id) => !id.startsWith("zigzag"))] },
    ],
    [
      "Zigzags held back to level 5",
      {
        arrivals: [
          RULES.arrivals[0],
          RULES.arrivals[1],
          [],
          [],
          RULES.arrivals[2],
        ],
      },
    ],
  ]);
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const [label, rules] of sets) {
    const cells = [];
    for (const player of players) {
      const m = measure(rules, player);
      kept[`${label} / ${player.name}`] = m;
      cells.push(`${m.rows} (${m.rowsLow} to ${m.rowsHigh})`);
    }
    body.push([label, ...cells]);
  }
  json.shapes = kept;
  out.push(
    "## The shapes",
    "",
    table(["Shapes", "New: rows", "Casual: rows", "Steady: rows"], body),
    "",
  );
}

// 4. What falls after a clear.
console.error("4. What falls after a clear.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const gravity of /** @type {const} */ (["loose", "rows"])) {
    for (const player of players) {
      const m = measure({ gravity }, player);
      kept[`${gravity} / ${player.name}`] = m;
      body.push([
        gravity === "loose" ? "What is cut loose falls" : "Whole rows fall",
        player.name,
        `${m.rows} (${m.rowsLow} to ${m.rowsHigh})`,
        `${m.looseShare}%`,
        m.chains,
        m.longestChain,
      ]);
    }
  }
  json.gravity = kept;
  out.push(
    "## What falls after a row clears",
    "",
    '"Fell differently" is the share of clears after which some group fell',
    "farther than whole rows would have. A chain is a clear whose fall filled",
    "another row.",
    "",
    table(
      [
        "Rule",
        "Player",
        "Rows",
        "Fell differently",
        "Chains per 100 clears",
        "Longest chain",
      ],
      body,
    ),
    "",
  );
}

// 5. The shake.
console.error("5. The shake.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const cost of [NO_SHAKE, 8, 10, 12, 16, 20]) {
    const cells = [];
    for (const player of players) {
      const m = measure({ shakeCost: cost }, player);
      kept[`${cost} / ${player.name}`] = m;
      cells.push(`${m.rows}`, `${m.shakes}`);
      if (player === CASUAL) {
        cells.push(
          m.shakes > 0 ? `${Math.round(m.rows / Math.max(1, m.shakes))}` : "",
        );
      }
    }
    body.push([cost === NO_SHAKE ? "No shake" : `${cost}`, ...cells]);
  }
  json.shake = kept;
  out.push(
    "## The shake",
    "",
    "A full meter is the static in the first column. A single row gives 1, 2",
    "rows 3, 3 rows 5 and 4 rows 8, and each wave of a chain after the first 2",
    "more.",
    "",
    table(
      [
        "Full meter",
        "New: rows",
        "shakes",
        "Casual: rows",
        "shakes",
        "rows a shake",
        "Steady: rows",
        "shakes",
      ],
      body,
    ),
    "",
  );
}

// 6. What a shake is worth when it is used.
console.error("6. What a shake is worth when it is used.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const player of players) {
    let shakes = 0;
    let cleared = 0;
    let holesGone = 0;
    let none = 0;
    for (let seed = 1; seed <= GAMES; seed++) {
      const game = newGame({}, seed);
      let before = { rows: 0, shakes: 0, lockRows: 0 };
      playGame(game, player, seed * 7919, LIMIT, (g, record) => {
        const lockRows = record.waves.reduce((n, w) => n + w.rows.length, 0);
        if (g.shakes > before.shakes) {
          shakes++;
          const byShake = g.rows - before.rows - lockRows;
          cleared += byShake;
          if (byShake === 0) none++;
        }
        before = { rows: g.rows, shakes: g.shakes, lockRows };
      });
      holesGone += game.holesShaken;
    }
    kept[player.name] = { shakes, cleared, holesGone, none };
    body.push([
      player.name,
      shakes,
      Math.round((10 * cleared) / Math.max(1, shakes)) / 10,
      Math.round((10 * holesGone) / Math.max(1, shakes)) / 10,
      `${Math.round((100 * none) / Math.max(1, shakes))}%`,
    ]);
  }
  json.shakeWorth = kept;
  out.push(
    "## What a shake clears",
    "",
    "The bots shake when the pile is within 4 rows of the rim or has 8 holes.",
    "",
    table(
      [
        "Player",
        "Shakes",
        "Rows a shake clears",
        "Holes a shake closes",
        "Shakes that cleared none",
      ],
      body,
    ),
    "",
  );
}

// 7. The dealer.
console.error("7. The dealer.");
{
  const body = [];
  /** @type {Record<string, unknown>} */
  const kept = {};
  for (const dealer of /** @type {const} */ (["crowd", "bag", "random"])) {
    const cells = [];
    let wait = 0;
    for (const player of players) {
      const m = measure({ dealer }, player);
      kept[`${dealer} / ${player.name}`] = m;
      cells.push(`${m.rows} (${m.rowsLow} to ${m.rowsHigh})`);
      if (player === STEADY) wait = m.stickWait;
    }
    body.push([
      {
        crowd:
          "As designed: a crowd, joined by a new set when those left are all one shape",
        bag: "A shuffled bag of each shape, refilled when empty",
        random: "Any shape, any time",
      }[dealer],
      ...cells,
      wait,
    ]);
  }
  json.dealer = kept;
  out.push(
    "## The dealer",
    "",
    "The wait is the longest run of clumps without a stick of 4 that 95% of",
    "the steady player's games stayed under.",
    "",
    table(
      [
        "Dealer",
        "New: rows",
        "Casual: rows",
        "Steady: rows",
        "Wait for a stick of 4",
      ],
      body,
    ),
    "",
  );
}

// 8. A player who never slips.
console.error("8. A player who never slips.");
{
  const m = measure({}, CAREFUL, 12, 1000);
  const bare = measure({ shakeCost: NO_SHAKE }, CAREFUL, 12, 1000);
  json.careful = { designed: m, noShake: bare };
  out.push(
    "## A player who never slips",
    "",
    "The careful bot uses the pocket and never slips. Like every player, it",
    "is not shown the clump that comes next. 12 games, each stopped at 1,000",
    "clumps.",
    "",
    table(
      ["Rules", "Games ended", "Rows", "Shakes", "Clears of 1 / 2 / 3 / 4, %"],
      [
        ["As designed", `${m.ended}%`, m.rows, m.shakes, m.sizes.join(" / ")],
        [
          "No shake",
          `${bare.ended}%`,
          bare.rows,
          bare.shakes,
          bare.sizes.join(" / "),
        ],
      ],
    ),
    "",
  );
}

// 9. The speed.
console.error("9. The speed.");
{
  const body = [];
  for (let level = 1; level <= RULES.topLevel; level++) {
    const ms = fallTime(RULES, level);
    body.push([
      level,
      ms,
      `${(((RULES.height + 1) * ms) / 1000).toFixed(1)} s`,
      (level - 1) * RULES.rowsPerLevel,
    ]);
  }
  out.push(
    "## The speed",
    "",
    "How long a clump takes to fall 1 row on its own, and to fall the whole",
    "board, at each level.",
    "",
    table(["Level", "ms a row", "Top to bottom", "Rows cleared"], body),
    "",
  );
}

const here = new URL(".", import.meta.url);
await writeFile(
  new URL("results.md", here),
  await tidy(out.join("\n"), "markdown"),
);
await writeFile(
  new URL("results.json", here),
  await tidy(JSON.stringify(json), "json"),
);
console.log(out.join("\n"));
