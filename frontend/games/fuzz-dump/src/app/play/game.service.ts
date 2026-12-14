import { Injectable, computed, inject, signal } from "@angular/core";
import { type RunStage, hasEnded, isUnderWay } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { RunLifecycle } from "@fz/game-ui/run_lifecycle";
import {
  type ShownGame,
  canPocket,
  canShake,
  shownGame,
} from "../../rules/game/shown";
import type { Command } from "../../rules/play/commands";
import type { PlayEvent } from "../../rules/play/events";
import type { FieldSteer } from "../../rules/play/field";
import { type FuzzDumpPlay, startPlay } from "../../rules/play/play";
import type { BoardCommand } from "../../view/input/commands";
import { type PlayMs, playMsAtStep } from "../../view/timeline/play_ms";

/** Names the card over the board: the start's, the pause's, or the count back into play (C13). */
export type BoardCard =
  | { readonly what: "start" }
  | { readonly what: "paused" }
  | { readonly what: "counting"; readonly count: number };

/**
 * Plays the game: holds its play, moves it on by the time the board's
 * frames take, hands it the player's commands, pauses and starts it as the
 * player asks, and shows what the rules show of it.
 *
 * What the rules show changes only as the play hands on an event, so it is
 * a signal; the time of play changes every frame, so the scene reads it
 * through {@link playMs}, never a signal a template would follow.
 *
 * Stand-in (U2): Play and Resume go straight into play, with no count; the
 * line says nothing; and nothing is saved, recorded or announced.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));

  private play: FuzzDumpPlay = this.create();
  /** The commands since the last frame, which the next frame hands the play, then empties. */
  private readonly queued: Command[] = [];
  private readonly steer: FieldSteer = { commands: this.queued };

  private readonly shownState = signal<ShownGame>(
    shownGame(this.play.field.game),
  );
  private readonly outcomeState = signal<RunStage>("ready");
  private readonly lineState = signal<string | null>(null);
  private readonly resultClosedState = signal(false);

  /** The game as the rules show it, as the last event left it. */
  readonly shown = this.shownState.asReadonly();

  /** Where the run stands: waiting for Play, in play, paused, or over. */
  readonly outcome = this.outcomeState.asReadonly();

  /** The card over the board, or null while none shows. */
  readonly card = computed<BoardCard | null>(() => {
    switch (this.outcomeState()) {
      case "ready":
        return { what: "start" };
      case "paused":
        return { what: "paused" };
      default:
        return null;
    }
  });

  /** The line under the board (C12), or null while it says nothing. */
  readonly line = this.lineState.asReadonly();

  /** Whether Pocket may be used now: in play, as the rules let it. */
  readonly canPocket = computed(
    () => this.outcomeState() === "playing" && canPocket(this.shownState()),
  );

  /** Whether Shake may be used now: in play, as the rules let it. */
  readonly canShake = computed(
    () => this.outcomeState() === "playing" && canShake(this.shownState()),
  );

  /** Whether the game has ended. */
  readonly ended = computed(() => hasEnded(this.outcomeState()));

  /** Whether a game is under way, which a new game would lose. */
  readonly inProgress = computed(() => isUnderWay(this.outcomeState()));

  /** Whether the card over an ended game has been put away. */
  readonly resultClosed = this.resultClosedState.asReadonly();

  /**
   * Moves the play on by the time a frame took, while it is in play and the
   * board is drawn, handing it the commands since the last frame, and
   * `hear` each event it hands on, once.
   */
  tick(deltaMs: number, hear: (event: PlayEvent) => void): void {
    if (this.outcomeState() !== "playing" || !this.drawn()) return;
    const { field } = this.play;
    const before = field.events.latest;
    this.play.advance(deltaMs, this.steer, ({ event }) => {
      if (event.type === "over") this.outcomeState.set("over");
      hear(event);
    });
    this.queued.length = 0;
    if (field.events.latest !== before) {
      this.shownState.set(shownGame(field.game));
    }
  }

  /** Returns how long the game has played, which pause stops. */
  playMs(): PlayMs {
    return playMsAtStep(this.play.field.now);
  }

  /** Does what a key, a swipe or a tap on the board asks: the run's commands, and the game's while it is in play. */
  override command(command: BoardCommand): void {
    if (typeof command === "string") {
      super.command(command);
    } else if (this.outcomeState() === "playing") {
      this.queued.push(command);
    }
  }

  /** Pauses the game in play. */
  pause(): void {
    if (this.outcomeState() === "playing") this.outcomeState.set("paused");
  }

  /** Starts a game waiting for Play, or goes on with one paused, once the board is drawn. */
  resume(): void {
    if (!this.drawn()) return;
    const outcome = this.outcomeState();
    if (outcome === "ready" || outcome === "paused") {
      this.outcomeState.set("playing");
    }
  }

  /**
   * Starts a new game, waiting for Play, asking first if one is under way,
   * and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.play = this.create();
    this.queued.length = 0;
    this.shownState.set(shownGame(this.play.field.game));
    this.outcomeState.set("ready");
    this.resultClosedState.set(false);
    this.began();
    return true;
  }

  /** Returns the play of a new game, from the next run's seed. */
  private create(): FuzzDumpPlay {
    return startPlay(this.numbers.next().seed);
  }
}
