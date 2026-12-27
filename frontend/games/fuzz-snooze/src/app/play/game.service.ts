import { Injectable, computed, inject, signal } from "@angular/core";
import { FieldPlay, type PlayFrame } from "@fz/core/field_play";
import { hasEnded } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { RunLifecycle } from "@fz/game-ui/run_lifecycle";
import { GAME_RANDOM } from "@fz/game-ui/random";
import type { FieldEvent } from "../../rules/field/events";
import {
  type Field,
  layOut,
  steerField,
  stepField,
} from "../../rules/field/field";
import {
  type RunMarks,
  catchUp,
  createRun,
  isInProgress,
  pause,
  resume,
} from "../../rules/run/run";
import { MOST_FRAME_MS, createFieldClock } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import type { Steer } from "../../rules/you/steer";
import type { FieldFrame } from "../../view/board/frame";
import { SHARED_HELD_WAYS } from "../controls/held_ways";

/** The frame the scene is handed, one object for a game, written again each frame. */
interface PlayedFrame extends PlayFrame {
  readonly field: Field;
  playMs: number;
}

/** Moves a game's field on, as its board's frames go by. */
type SnoozePlay = FieldPlay<Field, Steer, FieldEvent, PlayedFrame>;

/** The marks of a game the player started, on the numbers it was designed with. */
const UNMARKED: RunMarks = { tuned: false, reported: false };

/**
 * Plays the game: moves its field on by the time the board's frames take,
 * steered as the player steers, and pauses it, goes on with it and starts
 * another as they ask.
 *
 * Stand-in: every game is at Normal, no card shows over the board, nothing
 * is said, and neither the game nor its score is kept.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));
  private readonly held = inject(SHARED_HELD_WAYS);

  private shown = this.newFrame();
  private play = playOf(this.shown);
  private readonly run = signal(createRun(UNMARKED));

  /** Where the run stands. */
  readonly outcome = computed(() => this.run().stage);

  /** Whether the flock has landed. */
  readonly ended = computed(() => hasEnded(this.outcome()));

  /** Whether a game is under way, which a new one would lose. */
  readonly inProgress = computed(() => isInProgress(this.run()));

  /** Whether the card over an ended game is put away: at once, as there is none. */
  readonly resultClosed = this.ended;

  /**
   * Moves the game on by the time a frame took, once the board is drawn and
   * unless it is paused, steered as the frame steers it, and hands `hear`
   * each event since the last frame, once.
   *
   * The time of play goes on while the field waits and after the end, so
   * what is on the board stays alive and plays out.
   */
  tick(
    deltaMs: number,
    steer: Readonly<Steer>,
    hear: (event: Readonly<FieldEvent>) => void,
  ): void {
    const run = this.run();
    if (!this.drawn() || run.stage === "paused") return;
    this.shown.playMs += Math.min(deltaMs, MOST_FRAME_MS);
    this.play.advance(deltaMs, steer, hear);
    this.run.set(catchUp(run, this.shown.field));
  }

  /** Returns the field to draw, as it now stands: one object for the whole of a game. */
  frame(): FieldFrame {
    return this.shown;
  }

  /** Pauses the game under way. */
  pause(): void {
    this.run.update(pause);
  }

  /**
   * Goes on with a paused game, once the board is drawn, still until a fresh
   * key or touch: what was held down before counts for nothing. A game that
   * isn't paused goes on as it was, with all that is held.
   */
  resume(): void {
    if (!this.drawn()) return;
    const paused = this.run();
    const resumed = resume(paused, this.shown.field);
    if (resumed === paused) return;
    this.held.letGo();
    this.run.set(resumed);
  }

  /**
   * Starts a new game, waiting for the first key or touch, asking first if
   * one is under way, and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.held.letGo();
    this.shown = this.newFrame();
    this.play = playOf(this.shown);
    this.run.set(createRun(UNMARKED));
    this.began();
    return true;
  }

  /** Returns the frame of a new game, its field laid out from a seed of its own. */
  private newFrame(): PlayedFrame {
    const { seed } = this.numbers.next();
    return {
      field: layOut(seed, "normal", PINNED_TUNING),
      alpha: 0,
      playMs: 0,
    };
  }
}

/** Returns the play of a frame's field, by the rules and their clock. */
function playOf(shown: PlayedFrame): SnoozePlay {
  return new FieldPlay(
    shown.field,
    { steer: steerField, step: stepField },
    createFieldClock(),
    shown,
  );
}
