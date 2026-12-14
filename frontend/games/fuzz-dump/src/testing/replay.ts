// A game played on from commands at steps, as the board's frames hand them
// to the clock, so a spec can hold a timer, or a rule of the busy pile, to
// the outcome the design gives, on any frame rate.

import type { Game } from "../rules/game/game";
import type { Command } from "../rules/play/commands";
import type { LoggedEvent, PlayEvent } from "../rules/play/events";
import { type Field, createField } from "../rules/play/field";
import { FuzzDumpPlay } from "../rules/play/play";
import { PINNED_TIMING } from "../rules/timing";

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
