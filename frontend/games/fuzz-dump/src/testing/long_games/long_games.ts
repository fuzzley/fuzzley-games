// The long games: many seeded games of the players, each watched in every
// state for what the rules promise of every game (C18, C19): the crowd
// shows 2 shapes or more and never which comes next, no row is full at
// rest, no id is given twice, no fuzzball is on the tray but those rests
// put there, and nothing fills the tray as a game ends, or after.

import { isDeepStrictEqual } from "node:util";
import { squareOf } from "@fz/core/grid";
import { keysOf, recordOf } from "@fz/core/records";
import type { KindId } from "../../rules/clumps/shapes";
import { waitingOf } from "../../rules/crowd/counts";
import { type Game, newGame } from "../../rules/game/game";
import { fall, move, turn } from "../../rules/game/moves";
import { usePocket } from "../../rules/game/pocket";
import { drop, rest } from "../../rules/game/rest";
import { SHAKE_COST } from "../../rules/game/scoring";
import { shake } from "../../rules/game/shake";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import figures from "../../rules/golden/figures.json";
import { fullRows } from "../../rules/tray/pile";
import { COLUMNS, type Tray } from "../../rules/tray/tray";
import { seededDice } from "../players/dice";
import { type Action, playGame } from "../players/play";
import { PLAYERS, type PlayerName } from "../players/players";

/** What the long games hold the rules to, each as its spec says it, by the name its breaches are kept under. */
export const CHECKS = {
  twoShapes: "show 2 shapes waiting or more in every state",
  nextUnshown: "show the same in every state, whichever shape comes next",
  noFullRow: "leave no row full at rest",
  freshIds: "give each fuzzball that comes to rest an id no other had",
  restsOnly:
    "put no fuzzball on the tray but those rests put there, each keeping its kind and column and only falling",
  nothingAtEnd: "fill nothing on the tray as a game ends, or after",
} as const satisfies Readonly<Record<string, string>>;

/** The name a check's breaches are kept under, such as "freshIds". */
export type CheckName = keyof typeof CHECKS;

/** Every check's name, in `CHECKS`' order. */
export const CHECK_NAMES = keysOf(CHECKS);

/** Each check by its name and what it says, for a spec of each. */
export const CHECK_CASES: readonly {
  readonly check: CheckName;
  readonly says: string;
}[] = CHECK_NAMES.map((check) => ({ check, says: CHECKS[check] }));

/** The seeds of each player's long games: 256 a player, 1,024 games in all. */
export const LONG_GAME_SEEDS: readonly number[] = Array.from(
  { length: 256 },
  (_, place) => place + 1,
);

/**
 * The most clumps a long game plays before it stops, unless it ends.
 *
 * The careful player's games never end and take the longest a clump, so
 * this keeps its file to about 20 s on the devbox.
 */
export const LONG_GAME_LIMIT = 150;

/** Describes where the rules broke each check, a line for each breach naming the game and the state. */
export type Breaches = Readonly<Record<CheckName, readonly string[]>>;

/** Describes what a set of long games came to: how many games, ended, states and actions, and each check's breaches. */
export interface LongGames {
  readonly games: number;
  /** How many games ended before their limit of clumps. */
  readonly ended: number;
  /** How many clumps came to rest, over every game. */
  readonly clumps: number;
  /** How many states were watched, the games as dealt among them. */
  readonly states: number;
  readonly breaches: Breaches;
}

/** Describes what of the rules a watch reads a game by: what the view and the shell are shown of it, and what a player may try once it is over. */
export interface WatchedRules {
  readonly shown: (game: Game) => ShownGame;
  /** Each thing a player may try on a game, which a game that is over refuses. */
  readonly tries: readonly ((game: Game) => unknown)[];
}

/** The game's own rules, which the long games watch. */
export const GAME_RULES: WatchedRules = {
  shown: shownGame,
  tries: [
    (game) => move(game, -1),
    (game) => move(game, 1),
    (game) => turn(game, 1),
    fall,
    usePocket,
    shake,
    drop,
    rest,
  ],
};

/** Describes where a fuzzball stood when last seen, and what it was. */
interface Seen {
  readonly kind: KindId;
  readonly x: number;
  readonly y: number;
}

/**
 * Watches a game in every state for what the rules promise, from the game
 * handed in, as dealt, through each thing a player does to it, keeping
 * every breach of each check.
 */
export class GameWatch {
  /** Every breach found, by the check it breaks. */
  readonly breaches = noBreaches();

  /** How many states were watched so far, the game as handed in the first. */
  private watched = 1;

  /** Every id given a fuzzball, those on the tray as the game was handed in among them. */
  private readonly given = new Set<number>();

  /** Each fuzzball by its id, where it stood when last seen. */
  private readonly seen = new Map<number, Seen>();

  /** The tray as it stood before the latest action. */
  private before: Tray;

  /** Whether the game was over before the latest action. */
  private overBefore: boolean;

  /**
   * @param name Names the game in a breach, such as "casual 12".
   */
  constructor(
    private readonly game: Game,
    private readonly name: string,
    private readonly rules: WatchedRules = GAME_RULES,
  ) {
    this.before = [...game.tray];
    this.overBefore = game.over;
    game.tray.forEach((cell, place) => {
      if (cell !== null) {
        this.given.add(cell.id);
        this.seen.set(cell.id, {
          kind: cell.kind,
          ...squareOf(place, COLUMNS),
        });
      }
    });
    this.checkCrowd();
  }

  /** How many states were watched, the game as handed in the first. */
  get states(): number {
    return this.watched;
  }

  /** Watches the game as an action has left it. */
  readonly heard = (action: Action): void => {
    this.watched += 1;
    const placed = action.type === "drop" ? action.record.placed : [];
    for (const { at, cell } of placed) {
      if (this.given.has(cell.id)) {
        this.breach("freshIds", `gave ${String(cell.id)} again`);
      }
      this.given.add(cell.id);
      this.seen.set(cell.id, { kind: cell.kind, ...at });
    }
    this.walkTray();
    this.checkCrowd();
    if (fullRows(this.game.tray).length > 0) {
      this.breach("noFullRow", `left a row full after a ${action.type}`);
    }
    if (this.game.over && !this.overBefore && !this.endedClean(action)) {
      this.breach(
        "nothingAtEnd",
        `filled the tray as a ${action.type} ended the game`,
      );
    }
    this.before = [...this.game.tray];
    this.overBefore = this.game.over;
  };

  /** Checks the crowd in the state the game stands in. */
  private checkCrowd(): void {
    const shapes = Object.values(waitingOf(this.game)).filter(
      (count) => count > 0,
    );
    if (shapes.length < 2) {
      this.breach("twoShapes", "showed fewer than 2 shapes waiting");
    }
    const shown = this.rules.shown(this.game);
    for (const twin of twinsOf(this.game)) {
      if (!isDeepStrictEqual(this.rules.shown(twin), shown)) {
        this.breach("nextUnshown", `showed ${twin.next} coming next`);
      }
    }
  }

  /**
   * Walks the tray, and keeps a breach for each fuzzball no rest put on it,
   * whose kind or column changed since it was last seen, that rose, or
   * that shares its id.
   */
  private walkTray(): void {
    const ids = new Set<number>();
    this.game.tray.forEach((cell, place) => {
      if (cell === null) {
        return;
      }
      const at = squareOf(place, COLUMNS);
      const was = this.seen.get(cell.id);
      if (
        was?.kind !== cell.kind ||
        was.x !== at.x ||
        at.y < was.y ||
        ids.has(cell.id)
      ) {
        this.breach(
          "restsOnly",
          `held ${String(cell.id)} at ${String(at.x)},${String(at.y)}`,
        );
      }
      ids.add(cell.id);
      this.seen.set(cell.id, { kind: cell.kind, ...at });
    });
  }

  /**
   * Returns whether the action that ended the game left the tray holding
   * only what it held before and what the action put to rest, less what
   * cleared, and whether nothing a player does once it is over changes it.
   */
  private endedClean(action: Action): boolean {
    const expected = new Set(idsOf(this.before));
    if (action.type === "drop") {
      for (const { cell } of action.record.placed) {
        expected.add(cell.id);
      }
      for (const wave of action.record.waves) {
        for (const { cell } of wave.cleared) {
          expected.delete(cell.id);
        }
      }
    }
    const held = idsOf(this.game.tray);
    return (
      isDeepStrictEqual(
        held,
        [...expected].sort((a, b) => a - b),
      ) && isDeepStrictEqual(this.trayAfterTries(), this.game.tray)
    );
  }

  /** Returns the tray of a copy of the game, once the player has tried everything on it, the meter full. */
  private trayAfterTries(): Tray {
    const copy = structuredClone(this.game);
    copy.static = SHAKE_COST;
    for (const tried of this.rules.tries) {
      tried(copy);
    }
    return copy.tray;
  }

  /** Keeps a breach of a check, naming the game and the state. */
  private breach(check: CheckName, what: string): void {
    this.breaches[check].push(
      `${this.name}, state ${String(this.watched)}: ${what}`,
    );
  }
}

/**
 * Returns a game like the one handed in for each other shape in its crowd,
 * that shape coming next and the next taking its place in the crowd: the
 * games that differ from it only in which shape comes next.
 */
export function twinsOf(game: Game): readonly Game[] {
  const others = [...new Set(game.crowd)].filter(
    (shape) => shape !== game.next,
  );
  return others.map((shape) => {
    const crowd = [...game.crowd];
    crowd.splice(crowd.indexOf(shape), 1, game.next);
    return { ...game, crowd, next: shape };
  });
}

/**
 * Plays long games of a player, one for each seed, each to its end or a
 * limit of clumps come to rest, its dice seeded as the figures' games'
 * are, by the seed times figures.json's `dice`, and returns what they came
 * to, every state watched.
 */
export function playLongGames(
  player: PlayerName,
  seeds: readonly number[],
  limit: number,
): LongGames {
  const breaches = noBreaches();
  let ended = 0;
  let clumps = 0;
  let states = 0;
  for (const seed of seeds) {
    const game = newGame(seed);
    const watch = new GameWatch(game, `${player} ${String(seed)}`);
    const dice = seededDice(seed * figures.dice);
    const tally = playGame(game, PLAYERS[player], dice, limit, watch.heard);
    ended += tally.over ? 1 : 0;
    clumps += tally.clumps;
    states += watch.states;
    for (const check of CHECK_NAMES) {
      breaches[check].push(...watch.breaches[check]);
    }
  }
  return { games: seeds.length, ended, clumps, states, breaches };
}

/** Returns a list for each check's breaches, each empty. */
function noBreaches(): Record<CheckName, string[]> {
  return recordOf(CHECK_NAMES, () => []);
}

/** Returns the ids of a tray's fuzzballs, from the least. */
function idsOf(tray: Tray): readonly number[] {
  return tray
    .flatMap((cell) => (cell === null ? [] : [cell.id]))
    .sort((a, b) => a - b);
}
