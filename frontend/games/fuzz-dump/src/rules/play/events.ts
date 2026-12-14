import type { Square } from "@fz/core/grid";
import { EventLog, type NumberedEvent } from "@fz/core/event_log";
import type { ShapeId } from "../clumps/shapes";
import type { RestRecord, ShakeRecord } from "../game/records";
import { PINNED_TIMING, type Timing } from "../timing";
import { type Step, stepOf } from "./steps";

/** Describes what a step did, for the scene and the shell, each once. */
export type PlayEvent =
  /** A clump came in through the sky, from the crowd or out of the pocket. */
  | {
      readonly type: "arrived";
      readonly shape: ShapeId;
      readonly fromPocket: boolean;
    }
  /** The clump moved a column left (-1) or right (1). */
  | { readonly type: "moved"; readonly by: -1 | 1 }
  /** The clump turned, squeezed by `nudge` to find room, `{ x: 0, y: 0 }` where it had room. */
  | { readonly type: "turned"; readonly nudge: Square }
  /** The clump had no room for what was asked. */
  | { readonly type: "refused" }
  /**
   * The clump fell a row: moved down by the player, or by itself where
   * `byItself` says, which plays no step.
   */
  | { readonly type: "stepped"; readonly byItself?: true }
  /** The clump came to rest: what that did, its step, the step the pile is busy until, and the timing its beats were reckoned with. */
  | {
      readonly type: "rested";
      readonly record: RestRecord;
      readonly at: Step;
      readonly busyUntil: Step;
      /** The timing, which the rules always write; read it with `reckonedWith()`, as an event built without a play may leave it out. */
      readonly timing?: Timing;
    }
  /** The pile shook: what that did, its step, the step the pile is busy until, and the timing its beats were reckoned with. */
  | {
      readonly type: "shook";
      readonly record: ShakeRecord;
      readonly at: Step;
      readonly busyUntil: Step;
      /** The timing, which the rules always write; read it with `reckonedWith()`, as an event built without a play may leave it out. */
      readonly timing?: Timing;
    }
  /** The clump went into the pocket, and the shape there came out where it `swapped`. */
  | { readonly type: "pocketed"; readonly swapped: boolean }
  /** The meter filled. */
  | { readonly type: "meterFull" }
  /** The level went up, and new shapes joined the crowd where `newShapes` says. */
  | {
      readonly type: "level";
      readonly level: number;
      readonly newShapes: boolean;
    }
  /** The pile came near the rim, or fell back from it. */
  | { readonly type: "nearRim"; readonly near: boolean }
  /**
   * The game ended: its step, whether its last rest ended it, and the
   * timing in play then, by which the pile nods off where no rest plays
   * the end, as where the clump out of the pocket had no room.
   */
  | {
      readonly type: "over";
      readonly at: Step;
      /** Whether the game's last rest ended it, the rest's beats playing the end, which comes as they end. */
      readonly byRest: boolean;
      /** The timing, which the rules always write; read it with `reckonedWith()`, as an event built without a play may leave it out. */
      readonly timing?: Timing;
    };

/**
 * Describes a record of the play's event log: an event, numbered, and the
 * step it happened at.
 *
 * The log fills its records in place, so a record holds its event as a
 * field, which each new event replaces whole.
 */
export interface LoggedEvent extends NumberedEvent {
  /** The step it happened at: a command's as its step begins, a timer's as its step ends. */
  at: Step;
  event: PlayEvent;
}

/**
 * Returns the timing the beats of a rest's or a shake's event were
 * reckoned with, so the view places its moment by the numbers that kept
 * the pile busy: the one it carries, or the pinned one for an event built
 * without a play, which carries none.
 */
export function reckonedWith(event: { readonly timing?: Timing }): Timing {
  return event.timing ?? PINNED_TIMING;
}

/** How many events the log keeps, far more than a frame's steps make. */
export const EVENT_LOG_SIZE = 256;

/** Keeps the play's latest events, for the scene to play and the shell to hear. */
export class PlayEventLog extends EventLog<LoggedEvent> {
  constructor() {
    super(EVENT_LOG_SIZE, () => ({
      serial: 0,
      at: stepOf(0),
      event: { type: "stepped" },
    }));
  }

  /** Records an event at a step, numbered one past the latest. */
  add(at: Step, event: PlayEvent): void {
    const record = this.next();
    record.at = at;
    record.event = event;
  }
}
