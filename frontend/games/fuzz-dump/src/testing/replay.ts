// A game played on from commands at steps, as the board's frames hand them
// to the clock, so a spec can hold a timer, or a rule of the busy pile, to
// the outcome the design gives, on any frame rate; or played a rest at a
// time by a script, such as a golden game's moves made as commands.

import { itemAt } from "@fz/core/records";
import type { Turn } from "../rules/clumps/clump";
import { entryOf } from "../rules/game/arrival";
import type { Game } from "../rules/game/game";
import type { Command } from "../rules/play/commands";
import type { LoggedEvent, PlayEvent } from "../rules/play/events";
import { type Field, type FieldSteer, createField } from "../rules/play/field";
import { isBusy } from "../rules/play/moments";
import { FuzzDumpPlay } from "../rules/play/play";
import { PINNED_TIMING } from "../rules/timing";
import type { GoldenGame } from "./golden";

/** Describes a command handed to the clock at a step: taken as the step from `at` to the next begins. */
export interface TimedCommand {
  readonly at: number;
  readonly command: Command;
}

/** Describes an event of a replay, and the step it happened at. */
export interface ReplayEvent {
  readonly at: number;
  readonly event: PlayEvent;
}

/** Describes how a replay ended: the field as it stands, and each event it heard, in order. */
export interface Replayed {
  readonly field: Field;
  readonly events: readonly ReplayEvent[];
}

/**
 * Plays a game on for so many steps, frames of `frameMs` handing the clock
 * the commands at the step each starts at, and returns the field and every
 * event it heard.
 *
 * @throws {RangeError} for a frame of no whole number of steps, or longer
 *   than the clock plays at once, or a command at a step no frame starts
 *   at, before the first or past the last.
 */
export function replay(
  game: Game,
  commands: readonly TimedCommand[],
  steps: number,
  frameMs = 1,
): Replayed {
  if (
    !Number.isInteger(frameMs) ||
    frameMs < 1 ||
    frameMs > PINNED_TIMING.maxStepsPerFrame
  ) {
    throw new RangeError(
      `A frame of ${String(frameMs)} ms plays no whole number of steps, from 1 to ${String(PINNED_TIMING.maxStepsPerFrame)}.`,
    );
  }
  const misplaced = commands.find(
    ({ at }) => at < 0 || at >= steps || at % frameMs !== 0,
  );
  if (misplaced !== undefined) {
    throw new RangeError(
      `No frame of ${String(frameMs)} ms starts at step ${String(misplaced.at)} of ${String(steps)}.`,
    );
  }
  const play = new FuzzDumpPlay(createField(game));
  const events: ReplayEvent[] = [];
  const hear = ({ at, event }: Readonly<LoggedEvent>): void => {
    events.push({ at, event });
  };
  for (let start = 0; start < steps; start += frameMs) {
    const handed = commands
      .filter(({ at }) => at === start)
      .map(({ command }) => command);
    play.advance(Math.min(frameMs, steps - start), { commands: handed }, hear);
  }
  return { field: play.field, events };
}

/** Returns the steps a replay's events of a type happened at, in order. */
export function stepsOf(
  events: readonly ReplayEvent[],
  type: PlayEvent["type"],
): readonly number[] {
  return events.filter(({ event }) => event.type === type).map(({ at }) => at);
}

/** Returns a command at a step, for a replay's list. */
export function at(step: number, command: Command): TimedCommand {
  return { at: step, command };
}

/** Gives the commands a scripted player hands the clock for the clump in play, as the pile comes to rest. */
export type Script = (game: Readonly<Game>) => readonly Command[];

/** A frame's steering that asks nothing. */
const NO_COMMANDS: FieldSteer = { commands: [] };

/**
 * Plays a game on a step at a time for so many rests, or to its end, and
 * returns it: once the pile is at rest, the commands a script gives for the
 * game as it stands, all at one step, then steps until the clump comes to
 * rest.
 *
 * A script whose commands end in no drop waits for the clump to settle by
 * itself, and one that turns Relaxed on may wait for good.
 */
export function playRests(game: Game, rests: number, script: Script): Game {
  const play = new FuzzDumpPlay(createField(game));
  const heard = (): void => undefined;
  const last = game.clumps + rests;
  while (!game.over && game.clumps < last) {
    while (isBusy(play.field)) {
      play.advance(1, NO_COMMANDS, heard);
    }
    const clumps = game.clumps;
    play.advance(1, { commands: script(game) }, heard);
    while (!hasMovedOn(game, clumps)) {
      play.advance(1, NO_COMMANDS, heard);
    }
  }
  return game;
}

/** Returns whether a game has ended, or brought another clump to rest since it had so many. */
function hasMovedOn(game: Readonly<Game>, clumps: number): boolean {
  return game.over || game.clumps !== clumps;
}

/**
 * Returns a script that makes a golden game's moves as commands, as near
 * as they go from where each clump comes in: a shake, the pocket, the
 * turns and the moves to its turn and column, and a drop, which does
 * nothing once the pocket has ended the game. Past the golden game's last
 * move, it drops each clump where it comes in.
 *
 * A turn squeezed or a move stopped by the pile drops the clump elsewhere
 * than the golden game did, so the game it plays is like it, not the same.
 */
export function goldenScript({ moves }: GoldenGame): Script {
  return (game) => {
    if (game.clumps >= moves.length) {
      return [{ type: "drop" }];
    }
    const { shakes, pockets, drop } = itemAt(moves, game.clumps);
    const commands: Command[] = [
      ...(shakes ? [{ type: "shake" } as const] : []),
      ...(pockets ? [{ type: "pocket" } as const] : []),
    ];
    if (drop.from === "above") {
      const shape = pockets
        ? (game.pocket ?? game.next)
        : (game.clump?.shape ?? game.next);
      const by = drop.x - entryOf(shape).at.x;
      commands.push(
        ...TURNS_TO[drop.turn],
        ...Array.from({ length: Math.abs(by) }, () => ({
          type: "move" as const,
          by: by < 0 ? (-1 as const) : (1 as const),
        })),
      );
    }
    commands.push({ type: "drop" });
    return commands;
  };
}

/** The turns that bring a clump from its shape's own turn to each. */
const TURNS_TO: Readonly<Record<Turn, readonly Command[]>> = {
  0: [],
  1: [{ type: "turn", way: 1 }],
  2: [
    { type: "turn", way: 1 },
    { type: "turn", way: 1 },
  ],
  3: [{ type: "turn", way: -1 }],
};
