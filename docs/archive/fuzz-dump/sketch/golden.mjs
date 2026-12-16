/**
 * Plays the sketch's games with its players and writes them into the game
 * as golden games, which its rules are held to record for record, and the
 * figures the players' port is held to game for game.
 *
 * Run it as `node golden.mjs` to write `src/rules/golden/` in the game, or
 * `node golden.mjs --show <player> <seed> <move>` to print a golden game's
 * text after a move, 0 for the game as dealt, as the game's replay writes
 * it out. Writing takes about a minute.
 *
 * A golden game is a seed and each clump's move, a token each: `s` where
 * the player shook first, `p` where it used the pocket, then the turn and
 * the column its clump was set at above the sky before it was dropped,
 * `d` where it was dropped from where it was, or nothing where the game
 * ended in the pocket. Beside them are the digests of the game as dealt
 * and after each move: the move's records and the game it leaves, written
 * out a line each and hashed. The players' choices aren't kept, only what
 * they did, so a golden game replays on the rules alone.
 */

/**
 * @import { Fall, Game, LockRecord, Placed, ShakeRecord } from './engine.mjs'
 * @import { Player } from './bots.mjs'
 */

import { writeFile } from "node:fs/promises";
import { CAREFUL, CASUAL, NEW, STEADY, playGame } from "./bots.mjs";
import {
  distinctTurns,
  entry,
  newGame,
  shake,
  shapeById,
  turned,
} from "./engine.mjs";
import { tidy } from "../tidy.mjs";

/** The players whose games are kept, by the name their file takes. */
const PLAYERS = [CAREFUL, STEADY, CASUAL, NEW];

/** The seeds of each player's golden games. */
const GOLDEN_SEEDS = 10;

/** The most clumps a golden game plays, so the careful player's, which never end, stay small. */
const GOLDEN_LIMIT = 300;

/** The seeds of each player's figures. */
const FIGURE_SEEDS = 20;

/** The most clumps a game of the figures plays, as `report.mjs` plays them. */
const FIGURE_LIMIT = 2500;

/** The player's dice for a seed's game are seeded by the seed times this, as `report.mjs` seeds them. */
const DICE = 7919;

/** The numbers a new game draws from its seed: the clump in play and the next. */
const NEW_GAME_DRAWS = 2;

/** The salt of a digest's hash, as the game's replay salts it. */
const DIGEST_SALT = 0;

/**
 * @typedef {object} Played A move played, as a golden game keeps it.
 * @property {string} token The move.
 * @property {string} text The move's records and the game it left,
 *   written out.
 */

/**
 * Returns a whole number from 0 up to 2³² for four whole numbers, as
 * `@fz/core/random`'s `hashOf()` does, which the game's replay hashes by.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} c
 * @param {number} d
 * @returns {number}
 */
function hashOf(a, b, c, d) {
  let h = 0x9e3779b9 ^ Math.imul(a | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35) ^ Math.imul(b | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 13), 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) ^ Math.imul(d | 0, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return (h ^ (h >>> 14)) >>> 0;
}

/**
 * Returns a text's digest: 8 hex digits, `hashOf()` folded over it a
 * character at a time.
 *
 * @param {string} text
 * @returns {string}
 */
export function digestOf(text) {
  let digest = 0;
  for (let at = 0; at < text.length; at++) {
    digest = hashOf(digest, text.charCodeAt(at), at, DIGEST_SALT);
  }
  return digest.toString(16).padStart(8, "0");
}

/**
 * Returns a list of numbers written out, or a dash for none.
 *
 * @param {readonly number[]} numbers
 * @returns {string}
 */
function listed(numbers) {
  return numbers.length > 0 ? numbers.join(" ") : "-";
}

/**
 * Returns fuzzballs written out, each as `x,y,kind`, or a dash for none.
 *
 * @param {readonly Placed[]} cells
 * @returns {string}
 */
function placedOf(cells) {
  return cells.length > 0
    ? cells.map(({ x, y, kind }) => `${x},${y},${kind}`).join(" ")
    : "-";
}

/**
 * Returns falls written out, each as its fuzzballs, `;` between them, then
 * `>` and the rows it fell, or a dash for none.
 *
 * @param {readonly Fall[]} falls
 * @returns {string}
 */
function fallsOf(falls) {
  return falls.length > 0
    ? falls
        .map(
          ({ cells, by }) =>
            `${cells.map(({ x, y, kind }) => `${x},${y},${kind}`).join(";")}>${by}`,
        )
        .join(" ")
    : "-";
}

/**
 * Returns a game and the records of the move that left it written out, a
 * line each, as the game's replay writes them: the shake's, the rest's,
 * then the game's every field and its tray a row a line.
 *
 * @param {Game} game
 * @param {number} draws The numbers the game has drawn from its seed.
 * @param {ShakeRecord | null} shook
 * @param {LockRecord | null} rested
 * @returns {string}
 */
export function writtenOut(game, draws, shook, rested) {
  const lines = [];
  if (shook !== null) {
    lines.push(
      `shake falls ${fallsOf(shook.falls)}`,
      `shake rows ${listed(shook.rows)}`,
      `shake cleared ${placedOf(shook.cleared)}`,
      `shake settle ${fallsOf(shook.settle)}`,
      `shake score ${shook.score} holes ${shook.holesBefore}`,
    );
  }
  if (rested !== null) {
    lines.push(
      `rest placed ${placedOf(rested.placed)} dropped ${rested.dropped}`,
      ...rested.waves.map(
        (wave, place) =>
          `wave ${place + 1} rows ${listed(wave.rows)} cleared ${placedOf(wave.cleared)} falls ${fallsOf(wave.falls)} score ${wave.score} static ${wave.static}`,
      ),
      `rest levels ${rested.levelBefore} ${rested.levelAfter} over ${rested.over}`,
    );
  }
  const { active } = game;
  lines.push(
    `score ${game.score} rows ${game.rows} level ${game.level} static ${game.static}`,
    `clumps ${game.clumps} shakes ${game.shakes} holes ${game.holesShaken} draws ${draws} over ${game.over}`,
    active === null
      ? "clump -"
      : `clump ${active.shape.id} ${active.turn} ${active.x} ${active.y}`,
    `next ${game.queue[0]?.id ?? "-"} crowd ${game.bag.length > 0 ? game.bag.map(({ id }) => id).join(" ") : "-"}`,
    `pocket ${game.pocket?.id ?? "-"} used ${game.pocketUsed}`,
    ...game.grid.map((row) =>
      row.map((cell) => (cell === null ? "." : String(cell.kind))).join(""),
    ),
  );
  return lines.join("\n");
}

/**
 * Returns the move that set a clump to rest where its record says, as a
 * token: its turn and column above the sky, or `d` where it was dropped
 * from where it came in.
 *
 * @param {Game} game The game after the move.
 * @param {string} shapeId The shape it was.
 * @param {LockRecord} rested
 * @returns {string}
 */
function placementOf(game, shapeId, rested) {
  const shape = shapeById(shapeId);
  const at = restingAt(game, shape, rested);
  if (rested.dropped === at.y + shape.box) {
    return `${at.turn}.${at.x}`;
  }
  const start = entry(game.rules, shape);
  if (at.turn !== start.turn || at.x !== start.x) {
    throw new Error(`A ${shapeId} came to rest from neither above nor in.`);
  }
  return "d";
}

/**
 * Returns the turn and the box's place a clump came to rest at: its
 * fuzzballs as placed, or, where it had no room to rest, the clump left in
 * play.
 *
 * @param {Game} game
 * @param {import('./engine.mjs').Shape} shape
 * @param {LockRecord} rested
 * @returns {{ turn: number, x: number, y: number }}
 */
function restingAt(game, shape, rested) {
  if (rested.placed.length === 0) {
    const { active } = game;
    if (active === null) {
      throw new Error("A clump with no room to rest left none in play.");
    }
    return { turn: active.turn, x: active.x, y: active.y };
  }
  const key = (/** @type {readonly (readonly [number, number])[]} */ cells) =>
    cells
      .map(([x, y]) => `${x},${y}`)
      .sort()
      .join(" ");
  const placed = key(rested.placed.map(({ x, y }) => [x, y]));
  for (const turn of distinctTurns(shape)) {
    const cells = turned(shape, turn);
    const x =
      Math.min(...rested.placed.map((c) => c.x)) -
      Math.min(...cells.map(([cx]) => cx));
    const y =
      Math.min(...rested.placed.map((c) => c.y)) -
      Math.min(...cells.map(([, cy]) => cy));
    if (key(cells.map(([cx, cy]) => [cx + x, cy + y])) === placed) {
      return { turn, x, y };
    }
  }
  throw new Error(`No turn of a ${shape.id} covers what it placed.`);
}

/**
 * Returns a copy of a game a shake may be played on, leaving the game be.
 *
 * @param {Game} game
 * @returns {Game}
 */
function copyOf(game) {
  return {
    ...game,
    grid: game.grid.map((row) => row.slice()),
    queue: [...game.queue],
    bag: [...game.bag],
  };
}

/**
 * @typedef {object} Before The game as a clump's move began, for the move
 *   to be read from what it left.
 * @property {Game} game A copy of the game, for its shake to be played on.
 * @property {number} shakes
 * @property {string | null} clump The shape in play.
 * @property {string | null} pocket
 * @property {string | null} next
 */

/**
 * Returns what of a game a clump's move is read from, as the move begins.
 *
 * @param {Game} game
 * @returns {Before}
 */
function beforeOf(game) {
  return {
    game: copyOf(game),
    shakes: game.shakes,
    clump: game.active?.shape.id ?? null,
    pocket: game.pocket?.id ?? null,
    next: game.queue[0]?.id ?? null,
  };
}

/**
 * Returns a clump's move, read from the game it left: a shake where the
 * shakes went up, played again on the game as the move began to have its
 * record; the pocket where the shape in play went into it, or where the
 * game ended with no record; then where the clump came to rest.
 *
 * @param {Game} game The game after the move.
 * @param {number} draws The numbers the game has drawn from its seed.
 * @param {Before} before
 * @param {LockRecord | null} rested Null where the game ended in the
 *   pocket.
 * @returns {Played}
 */
function moveOf(game, draws, before, rested) {
  const shook = game.shakes > before.shakes ? shake(before.game) : null;
  const pocketed =
    rested === null ||
    ((game.pocket?.id ?? null) === before.clump &&
      before.pocket !== before.clump);
  const placed = pocketed ? (before.pocket ?? before.next) : before.clump;
  const placement =
    rested === null || placed === null ? "" : placementOf(game, placed, rested);
  return {
    token: `${shook === null ? "" : "s"}${pocketed ? "p" : ""}${placement}`,
    text: writtenOut(game, draws, shook, rested),
  };
}

/**
 * Plays a seed's game with a player by `playGame()`, its dice and all, to
 * its end or a limit of clumps, and returns the game as dealt and each
 * move, written out.
 *
 * `playGame()` tells of no move that ends a game in the pocket, so a game
 * over whose last rest didn't end it ended there.
 *
 * @param {Player} player
 * @param {number} seed
 * @param {number} limit
 * @returns {{ dealt: string, moves: Played[] }}
 */
export function goldenGame(player, seed, limit) {
  const game = newGame({}, seed);
  let draws = NEW_GAME_DRAWS;
  const deal = game.random;
  game.random = () => {
    draws += 1;
    return deal();
  };
  const dealt = writtenOut(game, draws, null, null);
  /** @type {Played[]} */
  const moves = [];
  let before = beforeOf(game);
  let endedAtRest = false;
  playGame(game, player, seed * DICE, limit, (_, rested) => {
    moves.push(moveOf(game, draws, before, rested));
    endedAtRest = rested.over;
    before = beforeOf(game);
  });
  if (game.over && !endedAtRest) {
    moves.push(moveOf(game, draws, before, null));
  }
  return { dealt, moves };
}

/**
 * Returns a player's golden games, each a line: its seed, its moves and its
 * digests.
 *
 * @param {Player} player
 * @returns {string[]}
 */
function goldenLines(player) {
  return Array.from({ length: GOLDEN_SEEDS }, (_, place) => {
    const seed = place + 1;
    const { dealt, moves } = goldenGame(player, seed, GOLDEN_LIMIT);
    const digests = [dealt, ...moves.map(({ text }) => text)].map(digestOf);
    return `${seed} | ${moves.map(({ token }) => token).join(" ")} | ${digests.join(" ")}`;
  });
}

/**
 * Returns a player's figures: for each seed, the rows, clumps and shakes
 * its game came to, as `report.mjs` plays it.
 *
 * @param {Player} player
 * @returns {number[][]}
 */
function figuresOf(player) {
  return Array.from({ length: FIGURE_SEEDS }, (_, place) => {
    const seed = place + 1;
    const tally = playGame(
      newGame({}, seed),
      player,
      seed * DICE,
      FIGURE_LIMIT,
    );
    return [seed, tally.rows, tally.clumps, tally.shakes];
  });
}

/**
 * Prints a golden game's text after a move, as `--show` asks.
 *
 * @param {string[]} args The player's name, the seed and the move.
 */
function show([name, seed, move]) {
  const player = PLAYERS.find((p) => p.name === name);
  if (player === undefined) {
    throw new Error(`No player is named "${name}".`);
  }
  const { dealt, moves } = goldenGame(player, Number(seed), GOLDEN_LIMIT);
  const texts = [dealt, ...moves.map(({ text }) => text)];
  const text = texts[Number(move)];
  if (text === undefined) {
    throw new Error(`The game has no move ${move}.`);
  }
  console.log(`${moves[Number(move) - 1]?.token ?? "as dealt"}\n${text}`);
}

/**
 * Writes every player's golden games and figures into the game.
 *
 * @returns {Promise<void>}
 */
async function writeAll() {
  const golden = new URL(
    "../../../../frontend/games/fuzz-dump/src/rules/golden/",
    import.meta.url,
  );
  for (const player of PLAYERS) {
    console.error(`Golden games of the ${player.name} player`);
    const file = {
      player: player.name,
      limit: GOLDEN_LIMIT,
      games: goldenLines(player),
    };
    await writeFile(
      new URL(`${player.name}.json`, golden),
      await tidy(JSON.stringify(file), "json"),
    );
  }
  console.error("The players' figures");
  const figures = {
    limit: FIGURE_LIMIT,
    dice: DICE,
    players: Object.fromEntries(PLAYERS.map((p) => [p.name, figuresOf(p)])),
  };
  await writeFile(
    new URL("figures.json", golden),
    await tidy(JSON.stringify(figures), "json"),
  );
}

if (import.meta.main) {
  const [flag, ...rest] = process.argv.slice(2);
  if (flag === "--show") {
    show(rest);
  } else {
    await writeAll();
  }
}
