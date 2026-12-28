import { Injectable, computed, inject, signal } from "@angular/core";
import { Countdown } from "@fz/core/clock";
import { itemAt } from "@fz/core/records";
import { hasEnded } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { RunLifecycle, speedQuestion } from "@fz/game-ui/run_lifecycle";
import { GAME_RANDOM } from "@fz/game-ui/random";
import type { FieldEvent } from "../../rules/field/events";
import { layOut } from "../../rules/field/field";
import { describeEvents, describePause } from "../../rules/run/describe";
import {
  type RunMarks,
  catchUp,
  countsForRecords,
  createRun,
  isInProgress,
  markTuned,
  pause,
  resume,
} from "../../rules/run/run";
import { SPEED_INFO, type Speed } from "../../rules/speed";
import { PINNED_TUNING } from "../../rules/tuning";
import type { Steer } from "../../rules/you/steer";
import type { FieldFrame } from "../../view/board/frame";
import { PINNED_FEEL } from "../../view/feel";
import type { SoundName } from "../../view/sounds/sounds";
import { SnoozePlay } from "../../view/snooze_play";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { SettingsService } from "../settings/settings.service";
import { RecordsService } from "../stats/records.service";

/** No sounds, which {@link GameService.takeSounds} hands back where none were asked for, rather than a new list each frame. */
const NO_SOUNDS: readonly SoundName[] = [];

/** The marks of a game the player started, on the numbers it was designed with. */
const UNMARKED: RunMarks = { tuned: false, reported: false };

/** Describes how a game ended, as its card shows it. */
export interface GameEnd {
  /** The wave it ended on. */
  readonly wave: number;
  readonly score: number;
  /** Whether the score beat the best at the game's speed. */
  readonly newBest: boolean;
}

/**
 * Plays the game: moves its field on by the time the board's frames take,
 * steered as the player steers, and pauses it, goes on with it and starts
 * another as they ask.
 *
 * It has a screen reader told of what happens, all of a frame's at once, as
 * the announcer says only the last of several things said together. The
 * first wave is told of as the player's first move starts the game, not
 * behind the card it starts from.
 *
 * Each game is played from its start to its end at the speed the settings had
 * as it began, and its score goes into that speed's records as it ends,
 * unless it was tuned or a bug report brought it. Its card opens once the end
 * has had time to be seen.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));
  private readonly held = inject(SHARED_HELD_WAYS);
  private readonly settings = inject(SettingsService);
  private readonly records = inject(RecordsService);

  /** The play of the game on the board, a signal that changes as a game begins, never as its field moves on. */
  private readonly play = signal(this.newPlay());
  private readonly run = signal(createRun(UNMARKED));

  /** The shell's own sounds asked for since the scene last took them, in order. */
  private readonly cued: SoundName[] = [];
  /** The wait from the end of a game that set a new best to its sound. */
  private readonly bestWait = new Countdown();
  /** The events a screen reader is still to be told of, in order: a frame's, and before the game starts those of every frame so far. */
  private readonly untold: Readonly<FieldEvent>[] = [];
  /** Takes in an event as a frame plays, one function for every frame. */
  private readonly takeEvent = (event: Readonly<FieldEvent>): void => {
    this.untold.push(event);
  };

  /** Where the run stands. */
  readonly outcome = computed(() => this.run().stage);

  /** Whether the flock has landed. */
  readonly ended = computed(() => hasEnded(this.outcome()));

  /** Whether a game is under way, which a new one would lose. */
  readonly inProgress = computed(() => isInProgress(this.run()));

  /**
   * The best score kept at the speed the game is played at, this game's among
   * them once it has ended, or null while there is none.
   */
  readonly best = computed(() => {
    const { speed } = this.play().field;
    const { best } = this.records.records()[speed];
    return best > 0 ? best : null;
  });

  private readonly resultOpenState = signal(false);
  private readonly lastEndState = signal<GameEnd | null>(null);

  /** Whether the ended game's card shows, from a moment after the end until a new game takes it off the board. */
  readonly resultOpen = this.resultOpenState.asReadonly();

  /** Whether the card over an ended game has been put away, which it never is: only a new game takes it off the board. */
  readonly resultClosed = signal(false).asReadonly();

  /** How the last game ended, or null before any has; kept as the next begins, since its card still shows it on its way off the board. */
  readonly lastEnd = this.lastEndState.asReadonly();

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
    const { field } = this.play();
    const before = this.untold.length;
    this.play().advance(deltaMs, steer, this.takeEvent);
    for (let at = before; at < this.untold.length; at++) {
      hear(itemAt(this.untold, at));
    }
    this.run.set(catchUp(run, field));
    this.countEndWait(deltaMs);
    if (this.ended() && !hasEnded(run.stage)) this.end();
    if (run.stage === "ready" && this.outcome() !== "ready") this.cue("start");
    if (this.outcome() !== "ready") this.tell();
  }

  /** Returns the field to draw, as it now stands: one object for the whole of a game. */
  frame(): FieldFrame {
    return this.play().frame();
  }

  /** Asks for one of the shell's own sounds, which the scene plays with its next frame. */
  cue(sound: SoundName): void {
    this.cued.push(sound);
  }

  /** Returns the shell's own sounds asked for since the last call, in order. */
  takeSounds(): readonly SoundName[] {
    return this.cued.length === 0 ? NO_SOUNDS : this.cued.splice(0);
  }

  /**
   * Pauses the game under way, and says so; and lets go of all that is held,
   * under way or not, as the release of a key or a finger may never come once
   * the player looks away.
   */
  pause(): void {
    this.held.letGo();
    const playing = this.run();
    const paused = pause(playing);
    if (paused === playing) return;
    this.run.set(paused);
    this.cue("pause");
    this.announcer.say(describePause(this.play().field));
  }

  /**
   * Goes on with a paused game, once the board is drawn, still until a fresh
   * key or touch: what was held down before counts for nothing. A game that
   * isn't paused goes on as it was, with all that is held.
   */
  resume(): void {
    if (!this.drawn()) return;
    const paused = this.run();
    const resumed = resume(paused, this.play().field);
    if (resumed === paused) return;
    this.held.letGo();
    this.run.set(resumed);
    this.cue("resume");
  }

  /**
   * Starts a new game, waiting for the first key or touch, asking first if
   * one is under way, and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.begin();
    return true;
  }

  /**
   * Starts a new game at another speed, which the settings keep, asking first
   * if one is under way, and resolves to whether it did.
   */
  async changeSpeed(speed: Speed): Promise<boolean> {
    const question = speedQuestion(SPEED_INFO[speed].name);
    if (!(await this.mayLoseRun(question))) return false;
    this.settings.update({ speed });
    this.begin();
    return true;
  }

  /** Puts a new game on the board, at the speed set, waiting for the first key or touch. */
  private begin(): void {
    this.held.letGo();
    this.play.set(this.newPlay());
    this.untold.length = 0;
    this.resultOpenState.set(false);
    this.bestWait.stop();
    this.run.set(createRun(UNMARKED));
    this.began();
  }

  /**
   * Marks the game as played on numbers the debug menu tuned, for good, so its
   * score stays out of the records.
   */
  markTuned(): void {
    this.run.update(markTuned);
  }

  /** Keeps the game's score in the records as it ends, where it counts for them, and has its card wait to open. */
  private end(): void {
    const { speed, wave, score } = this.play().field;
    const newBest =
      countsForRecords(this.run()) && this.records.recordEnd(speed, score);
    this.lastEndState.set({ wave, score, newBest });
    this.play().startCardWait();
    if (newBest) this.bestWait.start();
  }

  /** Counts a frame's time toward what waits on a game's end: its card, and a new best's sound. */
  private countEndWait(deltaMs: number): void {
    if (this.play().countCardWait(deltaMs, PINNED_FEEL.endCardMs)) {
      this.resultOpenState.set(true);
    }
    if (this.bestWait.count(deltaMs, PINNED_FEEL.endBestMs)) this.cue("best");
  }

  /** Has a screen reader told of all it is still to be told of, at once. */
  private tell(): void {
    const words = describeEvents(this.untold, this.play().field);
    if (words !== null) this.announcer.say(words);
    this.untold.length = 0;
  }

  /** Returns the play of a new game at the speed set, its field laid out from a seed of its own. */
  private newPlay(): SnoozePlay {
    const { seed } = this.numbers.next();
    const { speed } = this.settings.settings();
    return new SnoozePlay(layOut(seed, speed, PINNED_TUNING));
  }
}
