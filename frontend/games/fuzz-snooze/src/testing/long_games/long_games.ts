// The long games: whole games of the players from many seeds, each watched in
// every step for what the rules promise of every game.

import { keysOf, recordOf } from "@fz/core/records";
import type { FieldEvent } from "../../rules/field/events";
import { type Field, layOut } from "../../rules/field/field";
import { SPEEDS } from "../../rules/speed";
import { stepsIn } from "../../rules/stepper";
import type { Tuning } from "../../rules/tuning";
import { playOn } from "../players/play";
import { PLAYERS, type PlayerName } from "../players/players";
import { CHECKS, type CheckName, type Seen, seenOf } from "./checks";

/** The most steps a whole game is given to end in, an hour of play, far more than any has needed. */
export const MOST_STEPS = stepsIn(60 * 60_000);

/** The name of every check. */
const CHECK_NAMES = keysOf(CHECKS);

/** Lists where games broke each check, a line for each game that did. */
export type Breaches = Readonly<Record<CheckName, readonly string[]>>;

/** Describes what a set of long games came to. */
export interface LongGames {
  /** How many of them ended. */
  readonly ended: number;
  readonly breaches: Breaches;
}

/** Watches a game from its start, step by step, for the first step that breaks each check. */
export class GameWatch {
  /** The first breach of each check broken, which says the game and the step it can be played again to. */
  readonly breaches = new Map<CheckName, string>();

  private seen: Seen;

  private heard: number;

  /** @param name Names the game in a breach: its player, its seed and its speed. */
  constructor(
    private readonly field: Field,
    private readonly name: string,
  ) {
    this.seen = seenOf(field, null);
    this.heard = field.events.latest;
  }

  /** Checks the step the game has just taken. */
  readonly stepped = (): void => {
    const { field, seen: before } = this;
    const after = seenOf(field, before);
    const step = { field, events: this.eventsSince(), before, after };
    this.seen = after;
    for (const check of CHECK_NAMES) {
      const breach = CHECKS[check].breach(step);
      if (breach === null || this.breaches.has(check)) continue;
      const at = `${this.name}, step ${String(field.steps)}`;
      this.breaches.set(check, `${at}: ${breach}`);
    }
  };

  /** Returns what has happened since the last step. */
  private eventsSince(): readonly FieldEvent[] {
    const events: FieldEvent[] = [];
    this.field.events.forEachSince(this.heard, (event) => {
      events.push({ ...event });
    });
    this.heard = this.field.events.latest;
    return events;
  }
}

/** Plays a player's game from each seed at each speed to its end, by the numbers handed in for Normal, every step of it watched. */
export function playLongGames(
  player: PlayerName,
  seeds: readonly number[],
  normal: Tuning,
): LongGames {
  const breaches = recordOf<CheckName, string[]>(CHECK_NAMES, () => []);
  let ended = 0;
  for (const speed of SPEEDS) {
    for (const seed of seeds) {
      const field = layOut(seed, speed, normal);
      const watch = new GameWatch(
        field,
        `${player} from seed ${String(seed)} at ${speed}`,
      );
      playOn(field, PLAYERS[player], MOST_STEPS, watch.stepped);
      ended += field.over ? 1 : 0;
      watch.breaches.forEach((breach, check) => breaches[check].push(breach));
    }
  }
  return { ended, breaches };
}
