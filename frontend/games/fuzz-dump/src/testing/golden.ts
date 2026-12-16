// The golden games: the design's sketch played by its players, which
// docs/fuzz-dump/sketch/golden.mjs writes under `src/rules/golden/`, a file
// a player, and the rules are held to move by move. A golden game is a
// seed and each clump's move, beside the pinned digest of the game as dealt
// and after each move.
//
// A digest is a move's records and the game it leaves, written out a line
// each and hashed, as golden.mjs writes them from the sketch: the shake's
// every part, the rest's, each wave's, then the game's fields and its tray
// a row a line. It writes what the sketch's game has: no seed, no ids,
// which the sketch's fuzzballs lack (C18) and the golden games' spec holds
// apart, and not whether the game was relaxed, which the sketch's rules
// know nothing of.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isRecord } from "@fz/core/json";
import { hashOf } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { TURNS, type Turn } from "../rules/clumps/clump";
import { SHAPES } from "../rules/clumps/shapes";
import { type Game, newGame } from "../rules/game/game";
import { usePocket } from "../rules/game/pocket";
import type { RestRecord, ShakeRecord } from "../rules/game/records";
import { drop } from "../rules/game/rest";
import { shake } from "../rules/game/shake";
import { type Fall, type Placed, ROWS } from "../rules/tray/tray";
import { digitOf, pictureOf } from "./board_picture";
import { PLAYER_NAMES } from "./players/players";

/** The players whose games the sketch keeps, by the name of their file: every player. */
export const GOLDEN_PLAYERS = PLAYER_NAMES;

/** One of the players whose games the sketch keeps. */
export type GoldenPlayer = (typeof GOLDEN_PLAYERS)[number];

/** Describes where a golden move's clump is dropped from: set above the sky at a turn and a column, where it is, or nowhere, the game having ended in the pocket. */
export type GoldenDrop =
  | { readonly from: "above"; readonly turn: Turn; readonly x: number }
  | { readonly from: "where it is" }
  | { readonly from: "nowhere" };

/** Describes one clump's move in a golden game: a shake first or not, the pocket or not, and its drop. */
export interface GoldenMove {
  readonly shakes: boolean;
  readonly pockets: boolean;
  readonly drop: GoldenDrop;
}

/** Describes a golden game: a seed, the moves its player made, and its pinned digests. */
export interface GoldenGame {
  /** The player whose game it is, which, with its place in the player's file from 0, names it in a failure. */
  readonly player: string;
  readonly place: number;
  readonly seed: number;
  readonly moves: readonly GoldenMove[];
  /** The pinned digest of the game as dealt, then after each move. */
  readonly digests: readonly string[];
}

/** Describes a step of a golden game's replay: the game as it stands and what the move did, nothing for the game as dealt. */
export interface GoldenStep {
  readonly game: Game;
  readonly shook: ShakeRecord | null;
  readonly rested: RestRecord | null;
}

/** The folder that holds each player's golden games, a file a player. */
const GOLDEN = join(import.meta.dirname, "../rules/golden");

/** The salt of a digest's hash, as golden.mjs salts it. */
const DIGEST_SALT = 0;

/** A golden game as its player's file writes it: its seed, its moves, then its digests. */
const GOLDEN_GAME = /^(\d+) \| ([^|]*) \| ([0-9a-f]{8}(?: [0-9a-f]{8})*)$/;

/** A move as a golden game writes it: `s` for a shake, `p` for the pocket, then a turn and a column, `d`, or nothing. */
const GOLDEN_MOVE = /^(s?)(p?)(?:(\d)\.(-?\d+)|(d))?$/;

/** Returns a player's golden games, as its file under `src/rules/golden/` holds them. */
export function goldenGamesOf(player: GoldenPlayer): readonly GoldenGame[] {
  return goldenFileOf(
    JSON.parse(readFileSync(join(GOLDEN, `${player}.json`), "utf8")),
  );
}

/**
 * Returns the golden games of a player's file, as it reads.
 *
 * @throws {Error} for a file of no golden games' shape, naming the game
 *   that isn't.
 */
export function goldenFileOf(file: unknown): readonly GoldenGame[] {
  if (!isRecord(file) || typeof file["player"] !== "string") {
    throw new Error("A golden file names its player.");
  }
  const { player, games } = file;
  if (!Array.isArray(games)) {
    throw new Error(`The ${player} player's golden file lists no games.`);
  }
  return games.map((line: unknown, place) => {
    const read = goldenGameOf(line, player, place);
    if (read === null) {
      throw new Error(
        `Game ${String(place)} of the ${player} player isn't a golden game.`,
      );
    }
    return read;
  });
}

/**
 * Returns a game, and the records of the move that left it, written out as
 * a golden game's digest is: a line each for the shake's parts, the rest's
 * and each wave's, then the game's fields and its tray a row a line, a
 * dash for what isn't there.
 */
export function writtenOut(
  game: Game,
  shook: ShakeRecord | null,
  rested: RestRecord | null,
): string {
  return [
    ...(shook === null ? [] : shakeLines(shook)),
    ...(rested === null ? [] : restLines(rested)),
    ...gameLines(game),
  ].join("\n");
}

/** Returns a text's digest: 8 hex digits of a 32-bit hash, `hashOf()` folded over it a character at a time. */
export function digestOf(text: string): string {
  let digest = 0;
  for (let at = 0; at < text.length; at++) {
    digest = hashOf(digest, text.charCodeAt(at), at, DIGEST_SALT);
  }
  return digest.toString(16).padStart(8, "0");
}

/**
 * Plays a golden game's moves on a new game of its seed, throwing at the
 * first digest that differs from the pinned one, naming the move, the two
 * digests and the game written out.
 *
 * @param onStep Hears each step, the game as dealt first, once its digest
 *   matches.
 */
export function replayGolden(
  golden: GoldenGame,
  onStep: (step: GoldenStep) => void = () => undefined,
): void {
  const game = newGame(golden.seed);
  golden.digests.forEach((expected, move) => {
    const step =
      move === 0
        ? { game, shook: null, rested: null }
        : played(game, itemAt(golden.moves, move - 1));
    const text = writtenOut(step.game, step.shook, step.rested);
    if (digestOf(text) !== expected) {
      throw new Error(mismatch(golden, move, expected, text));
    }
    onStep(step);
  });
}

/**
 * Returns what a golden game's moves write out, played on the rules as they
 * stand from a new game of its seed, whatever its pinned digests: the game
 * as dealt, then the game and the records after each move.
 */
export function goldenTextsOf(
  seed: number,
  moves: readonly GoldenMove[],
): readonly string[] {
  const game = newGame(seed);
  return [
    writtenOut(game, null, null),
    ...moves.map((move) => {
      const { shook, rested } = played(game, move);
      return writtenOut(game, shook, rested);
    }),
  ];
}

/** Plays a golden move on a game: the shake, the pocket, then the drop. */
function played(game: Game, move: GoldenMove): GoldenStep {
  const shook = move.shakes ? shake(game) : null;
  if (move.pockets) {
    usePocket(game);
  }
  const { drop: from } = move;
  if (from.from === "nowhere") {
    return { game, shook, rested: null };
  }
  if (from.from === "above" && game.clump !== null) {
    const { shape } = game.clump;
    game.clump = {
      shape,
      turn: from.turn,
      at: { x: from.x, y: -SHAPES[shape].box },
    };
  }
  return { game, shook, rested: drop(game) };
}

/** Returns a shake's record written out, a line a part. */
function shakeLines(shook: ShakeRecord): readonly string[] {
  return [
    `shake falls ${fallsOf(shook.falls)}`,
    `shake rows ${listed(shook.rows)}`,
    `shake cleared ${placedOf(shook.cleared)}`,
    `shake settle ${fallsOf(shook.settle)}`,
    `shake score ${String(shook.score)} holes ${String(shook.holesBefore)}`,
  ];
}

/** Returns a rest's record written out: what it placed, each wave, then its levels. */
function restLines(rested: RestRecord): readonly string[] {
  return [
    `rest placed ${placedOf(rested.placed)} dropped ${String(rested.dropped)}`,
    ...rested.waves.map(
      (wave, place) =>
        `wave ${String(place + 1)} rows ${listed(wave.rows)} cleared ${placedOf(wave.cleared)} falls ${fallsOf(wave.falls)} score ${String(wave.score)} static ${String(wave.static)}`,
    ),
    `rest levels ${String(rested.levelBefore)} ${String(rested.levelAfter)} over ${String(rested.over)}`,
  ];
}

/** Returns a game's fields written out, then its tray a row a line: all but its seed, its next id and whether it was relaxed, which the sketch's game has none of. */
function gameLines(game: Game): readonly string[] {
  const { clump } = game;
  return [
    `score ${String(game.score)} rows ${String(game.rows)} level ${String(game.level)} static ${String(game.static)}`,
    `clumps ${String(game.clumps)} shakes ${String(game.shakes)} holes ${String(game.holesShaken)} draws ${String(game.draws)} over ${String(game.over)}`,
    clump === null
      ? "clump -"
      : `clump ${clump.shape} ${String(clump.turn)} ${String(clump.at.x)} ${String(clump.at.y)}`,
    `next ${game.next} crowd ${game.crowd.length > 0 ? game.crowd.join(" ") : "-"}`,
    `pocket ${game.pocket ?? "-"} used ${String(game.pocketUsed)}`,
    ...pictureOf(game.tray, ROWS),
  ];
}

/** Returns a list of numbers written out, or a dash for none. */
function listed(numbers: readonly number[]): string {
  return numbers.length > 0 ? numbers.join(" ") : "-";
}

/** Returns a fuzzball written out as `x,y,kind`, its kind a digit from 1 in `KIND_IDS`' order. */
function fuzzballOf({ at, cell }: Placed): string {
  return `${String(at.x)},${String(at.y)},${digitOf(cell.kind)}`;
}

/** Returns fuzzballs written out, or a dash for none. */
function placedOf(cells: readonly Placed[]): string {
  return cells.length > 0 ? cells.map(fuzzballOf).join(" ") : "-";
}

/** Returns falls written out, each its fuzzballs, `;` between them, then `>` and the rows it fell, or a dash for none. */
function fallsOf(falls: readonly Fall[]): string {
  return falls.length > 0
    ? falls
        .map(
          ({ cells, by }) => `${cells.map(fuzzballOf).join(";")}>${String(by)}`,
        )
        .join(" ")
    : "-";
}

/** Returns a golden game from its line in its player's file, or null for a line of no golden game's form. */
function goldenGameOf(
  line: unknown,
  player: string,
  place: number,
): GoldenGame | null {
  const read = typeof line === "string" ? GOLDEN_GAME.exec(line) : null;
  if (read === null) {
    return null;
  }
  const [, seed = "", tokens = "", digests = ""] = read;
  const moves = tokens.split(" ").map(goldenMoveOf);
  const pinned = digests.split(" ");
  if (moves.includes(null) || pinned.length !== moves.length + 1) {
    return null;
  }
  return {
    player,
    place,
    seed: Number(seed),
    moves: moves.filter((move) => move !== null),
    digests: pinned,
  };
}

/** Returns a golden move from its token, or null for a token of no move's form. */
function goldenMoveOf(token: string): GoldenMove | null {
  const read = token === "" ? null : GOLDEN_MOVE.exec(token);
  const turn = TURNS.find((each) => String(each) === read?.[3]);
  if (read === null || (read[3] !== undefined && turn === undefined)) {
    return null;
  }
  const [, shakes, pockets, , x, where] = read;
  return {
    shakes: shakes === "s",
    pockets: pockets === "p",
    drop:
      turn !== undefined
        ? { from: "above", turn, x: Number(x) }
        : where === "d"
          ? { from: "where it is" }
          : { from: "nowhere" },
  };
}

/** Returns what a golden game's replay says where a digest differs from the pinned one. */
function mismatch(
  golden: GoldenGame,
  move: number,
  expected: string,
  text: string,
): string {
  const { player, place, seed } = golden;
  const when = move === 0 ? "as dealt" : `after move ${String(move)}`;
  return [
    `The ${player} player's golden game ${String(place)}, of seed ${String(seed)}, differs from its pinned digest ${when}.`,
    `  pinned digest        ${expected}`,
    `  the game's digest    ${digestOf(text)}`,
    "The game's, written out:",
    text,
  ].join("\n");
}
