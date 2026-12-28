import {
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import { itemAt } from "@fz/core/records";
import { type RunStage, hasEnded, isUnderWay } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { LOAD_QUESTION } from "@fz/game-ui/bug_report";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { RunLifecycle } from "@fz/game-ui/run_lifecycle";
import { nodOffMs } from "../../rules/beats/beats";
import type { Game } from "../../rules/game/game";
import { type ShownGame, canPocket, canShake } from "../../rules/game/shown";
import { type Command, HELD_WAYS } from "../../rules/play/commands";
import type { LoggedEvent, PlayEvent } from "../../rules/play/events";
import type { FieldSteer } from "../../rules/play/field";
import { type FuzzDumpPlay, playOf, startPlay } from "../../rules/play/play";
import type { Step } from "../../rules/play/steps";
import {
  describeEvents,
  describePause,
  describeResume,
  lineAfter,
} from "../../rules/run/describe";
import { isSavePoint } from "../../rules/run/saved_game";
import type { Timing } from "../../rules/timing";
import type { BoardCommand } from "../../view/input/commands";
import type { SoundName } from "../../view/sounds/sounds";
import {
  type PlayMs,
  playMsAtStep,
  playMsOf,
} from "../../view/timeline/play_ms";
import { TuningService } from "../debug/tuning.service";
import { SettingsService } from "../settings/settings.service";
import { RecordsService } from "../stats/records.service";
import { ResumeCount } from "./countdown";

/** Names the card over the board: the start's, the pause's, or the count back into play. */
export type BoardCard =
  | { readonly what: "start" }
  | { readonly what: "paused" }
  | { readonly what: "counting"; readonly count: number };

/**
 * The events that change nothing the shell shows: the clump's own motions,
 * a move it had no room for, and the pile nearing the rim, which only the
 * fuzzballs show.
 */
const SCENE_ONLY: ReadonlySet<PlayEvent["type"]> = new Set([
  "moved",
  "turned",
  "refused",
  "stepped",
  "nearRim",
]);

/** Returns whether an event changes something the shell shows. */
function showsInShell({ type }: PlayEvent): boolean {
  return !SCENE_ONLY.has(type);
}

/** No sounds, which {@link GameService.takeSounds} hands back where none were asked for, rather than a new list each frame. */
const NO_SOUNDS: readonly SoundName[] = [];

/**
 * Plays the game: holds its play, moves it on by the time the board's
 * frames take, hands it the player's commands, pauses it and starts it as
 * the player asks, counting 3, 2, 1 back into play at Resume, and
 * shows what the rules show of it.
 *
 * While it counts, the run is in play, so Pause, Esc and P pause it again,
 * but the play stands still, and of the game's commands takes only a hold
 * or a let-go, kept for when it goes on.
 *
 * It hands the play Relaxed as the setting has it, as each game starts
 * and at each change while one is under way, paused or not, so a game
 * Relaxed was turned on in for any part of it stays a relaxed one,
 * though turned off before it goes on. A game a bug report carried is
 * handed Relaxed as the report had it, until the setting is made to match.
 *
 * Each frame's events are read into the shell before the scene hears them:
 * the game as the rules show it, the line under the board, and what the
 * announcer says, all the frame's events at once, since the
 * announcer says only the last of several things said together.
 *
 * As the game ends, its score goes into the records, unless a bug report
 * carried it. The play goes on until its card opens, once the pile has
 * nodded off and no dialog covers the board, with the `best` sound on a new
 * best.
 *
 * Each frame hands the play the timing in use before its steps,
 * `TuningService.timing()`, the pinned one until the debug menu tunes it,
 * so each play starts by it and a number tuned at `?debug` counts from the
 * next step. The card waits on the nod off by the timing the game's
 * last rest carries, which the scene draws the nod off by, or the end's
 * own where a pocket ended the game.
 *
 * What the rules show changes only as the play hands on an event, as the
 * clump's settle starts or stops counting down on the pile, or as Relaxed
 * makes the game a relaxed one. The shell follows it as a signal,
 * {@link shown}, which the clump's own motions and its settle leave alone;
 * the scene reads it as it stands through {@link shownNow}, as it reads the
 * time of play, which changes every frame, through {@link playMs}: never a
 * signal a template would follow.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));
  private readonly settings = inject(SettingsService);
  private readonly records = inject(RecordsService);
  private readonly tuning = inject(TuningService);

  private play: FuzzDumpPlay = this.create();
  /** The commands since the last frame, which the next frame hands the play, then empties. */
  private readonly queued: Command[] = [];
  private readonly steer: FieldSteer = { commands: this.queued };
  /** The count back into play, which counts only while the player resumes. */
  private readonly count = new ResumeCount();
  /** The shell's own sounds asked for since the scene last took them, in order. */
  private readonly cued: SoundName[] = [];
  /** The events the play handed on in the frame under way, in order: one list for every frame, emptied as each begins. */
  private readonly frameEvents: PlayEvent[] = [];
  /** The step each of the frame's events came at, beside it in {@link frameEvents}. */
  private readonly frameSteps: Step[] = [];
  /** Whether the play was last handed Relaxed on, as a game begins with it off. */
  private relaxedHanded = false;
  /** When the ended game's card opens, once the pile has nodded off, put off while a dialog covers the board, or null where it isn't waiting to. */
  private resultAt: PlayMs | null = null;
  /** The timing of the rest the game ended on, which its nod off is drawn by, or null before one. */
  private endTiming: Timing | null = null;

  /**
   * Takes an event the play hands on into the frame's lists, and the time
   * the ended game's card opens, once the pile has nodded off. It is made
   * once, rather than a function for each frame.
   */
  private readonly takeEvent = ({ at, event }: Readonly<LoggedEvent>): void => {
    this.frameEvents.push(event);
    this.frameSteps.push(at);
    if (event.type === "rested" && event.record.over) {
      this.endTiming = event.timing;
    }
    if (event.type === "over") {
      const nodOff = nodOffMs(this.endTiming ?? event.timing);
      this.resultAt = playMsOf(playMsAtStep(at) + nodOff);
    }
  };

  /** The game as the rules show it, anew at every event and as the clump's settle starts or stops or Relaxed makes the game a relaxed one, which the scene reads. */
  private now: ShownGame = this.play.gameShown();

  private readonly shownState = signal<ShownGame>(this.now);
  private readonly outcomeState = signal<RunStage>("ready");
  private readonly lineState = signal<string | null>(null);
  private readonly resultOpenState = signal(false);
  private readonly newBestState = signal(false);
  private readonly savePointsState = signal(0);
  private readonly reportedState = signal(false);

  /**
   * The game as the shell shows it, as the last event that changed
   * something here, or Relaxed, left it. Where the clump in play stands,
   * and whether it settles, lags, as a move, a turn, a fall or a settle
   * refreshes nothing here; the scene reads {@link shownNow}.
   */
  readonly shown = this.shownState.asReadonly();

  /** Where the run stands: waiting for Play, in play, paused, or over. */
  readonly outcome = this.outcomeState.asReadonly();

  /**
   * Whether the clump may move: the game is in play, and not counting back
   * into it, so a button that moves it may be used.
   */
  readonly moving = computed(
    () => this.outcomeState() === "playing" && this.count.count() === null,
  );

  /** The card over the board, or null while none shows. */
  readonly card = computed<BoardCard | null>(() => {
    const count = this.count.count();
    switch (this.outcomeState()) {
      case "ready":
        return { what: "start" };
      case "paused":
        return { what: "paused" };
      case "playing":
        return count === null ? null : { what: "counting", count };
      default:
        return null;
    }
  });

  /**
   * The line under the board: what the last rest or shake showed, as
   * the rules word it, until the next, or null while it shows nothing.
   */
  readonly line = this.lineState.asReadonly();

  /** Whether Pocket may be used now: while the clump may move, as the rules let it. */
  readonly canPocket = computed(
    () => this.moving() && canPocket(this.shownState()),
  );

  /** Whether Shake may be used now: while the clump may move, as the rules let it. */
  readonly canShake = computed(
    () => this.moving() && canShake(this.shownState()),
  );

  /** Whether the game has ended. */
  readonly ended = computed(() => hasEnded(this.outcomeState()));

  /** Whether a game is under way, which a new game would lose. */
  readonly inProgress = computed(() => isUnderWay(this.outcomeState()));

  /** Whether the card over an ended game has been put away, which it never is: only a new game takes it off the board. */
  readonly resultClosed = signal(false).asReadonly();

  /** Whether the ended game's card shows: once the pile has nodded off. */
  readonly resultOpen = this.resultOpenState.asReadonly();

  /**
   * The best the game counts toward: the relaxed best for a relaxed game,
   * else the best, as the records keep it, with this game's score among
   * them, as a reported game's is though the records never take it.
   */
  readonly best = computed(() => {
    const { best, relaxedBest } = this.records.records();
    const { relaxed, score } = this.shownState();
    return Math.max(relaxed ? relaxedBest : best, score);
  });

  /** Whether the ended game set a new best. */
  readonly newBest = this.newBestState.asReadonly();

  /**
   * Counts the frames that changed what a saved game keeps beyond where the
   * clump in play stands: each rest, pocketing and shake, for the game to
   * be saved at, rather than at every move.
   */
  readonly savePoints = this.savePointsState.asReadonly();

  /**
   * Whether the game on the board is one a bug report carried, which is not
   * the player's own, so nothing of it goes into the records.
   */
  readonly reported = this.reportedState.asReadonly();

  constructor() {
    super();
    // An effect sees only the setting's latest value, which holds each
    // change, since turning Relaxed on during a game waits on its question.
    effect(() => {
      const { relaxed } = this.settings.settings();
      untracked(() => {
        if (this.inProgress()) this.handRelaxed(relaxed);
      });
    });
  }

  /**
   * Moves the game on by the time a frame took, once the board is drawn:
   * the count back into play while it counts, else the play while the clump
   * may move, or until an ended game's card opens, handing the play the
   * commands since the last frame, reading the frame's events into the
   * shell, and handing `hear` each, once, with the step it came at. The wait
   * for the ended game's card stands still while a dialog covers the board,
   * though the pile nods off behind it.
   */
  tick(deltaMs: number, hear: (event: PlayEvent, at: Step) => void): void {
    if (!this.drawn()) return;
    if (this.count.count() !== null) {
      this.countFor(deltaMs);
      return;
    }
    if (!this.moving() && this.resultAt === null) return;
    const from = this.playMs();
    const events = this.frameEvents;
    events.length = 0;
    this.frameSteps.length = 0;
    this.play.tune(this.tuning.timing());
    this.play.advance(deltaMs, this.steer, this.takeEvent);
    this.queued.length = 0;
    if (events.length > 0) {
      this.readFrame(events);
      for (let i = 0; i < events.length; i++) {
        hear(itemAt(events, i), itemAt(this.frameSteps, i));
      }
    } else if (this.play.changedWithoutEvent(this.now)) {
      // No event tells of it, as the pile's busy time ends or Relaxed is turned on or off.
      this.showAnew(events);
    }
    this.waitForResult(this.playMs() - from);
  }

  /**
   * Returns the game as the rules show it now, anew at every event and as
   * the clump's settle starts or stops or Relaxed makes the game a relaxed
   * one, the clump in play where it stands, for the scene to read each
   * frame.
   */
  shownNow(): ShownGame {
    return this.now;
  }

  /** Returns how long the game has played, which pause and the count stop. */
  playMs(): PlayMs {
    return playMsAtStep(this.play.field.now);
  }

  /**
   * Returns the shell's own sounds asked for since the last call, in order,
   * for the scene to play at once: the cards' (`start`, `pause`, `count`
   * and `resume`), and `best` as a new best's card opens.
   */
  takeSounds(): readonly SoundName[] {
    return this.cued.length === 0 ? NO_SOUNDS : this.cued.splice(0);
  }

  /**
   * Does what a key, a swipe, a tap or a button asks: the run's commands,
   * and the game's while the clump may move.
   *
   * A let-go always passes, so nothing held sticks. A hold passes while the
   * game counts back into play too, so a key held through the count holds
   * the clump going as the count ends. Relaxed follows the setting alone,
   * so a relax command is never taken here.
   */
  override command(command: BoardCommand): void {
    if (typeof command === "string") {
      super.command(command);
    } else if (this.takes(command)) {
      this.queued.push(command);
    }
  }

  /**
   * Pauses the game in play, or counting back into it, letting go of every
   * way the clump is held going, since the keys' and the buttons' release
   * may never come, and says so.
   */
  pause(): void {
    if (this.outcomeState() !== "playing") return;
    this.count.stop();
    this.outcomeState.set("paused");
    for (const way of HELD_WAYS) this.queued.push({ type: "letGo", way });
    this.cued.push("pause");
    this.announcer.say(describePause(this.shownState().score));
  }

  /**
   * Starts a game waiting for Play at once, or counts a paused one back into
   * play, once the board is drawn.
   */
  resume(): void {
    if (!this.drawn()) return;
    switch (this.outcomeState()) {
      case "ready":
        this.handRelaxed(this.settings.settings().relaxed);
        this.outcomeState.set("playing");
        this.cued.push("start");
        return;
      case "paused":
        this.count.start();
        this.outcomeState.set("playing");
        this.cued.push("count");
        return;
      default:
        return;
    }
  }

  /**
   * Starts a new game, waiting for Play, asking first if one is under way,
   * and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.begin(this.create(), "ready");
    return true;
  }

  /**
   * Takes up a game where it was left, paused, with its pile at rest and no
   * clump coming in, as a saved game is after a reload, and says so: the
   * player's own unless `reported` says a bug report carried it.
   *
   * The play changes the game in place, so a caller hands over one it no
   * longer keeps.
   */
  takeUp(game: Game, reported = false): void {
    this.pausedOn(game, {
      relaxed: this.settings.settings().relaxed,
      reported,
    });
  }

  /**
   * Takes up a game a bug report carried, as {@link takeUp} takes up a
   * saved one, or one that was over as over, under its card, asking first
   * if one is under way, and resolves to whether it did.
   *
   * It hands a game under way Relaxed as the report had it, `relaxed`,
   * rather than as the setting stands, so the setting is left alone until
   * the player says yes. A caller then sets it to match at once, before
   * the setting's next change reaches the game.
   *
   * A reported game is not the player's own, so nothing of it goes into
   * the records.
   */
  async load(game: Game, relaxed: boolean): Promise<boolean> {
    if (!(await this.mayLoseRun(LOAD_QUESTION))) return false;
    if (game.over) {
      this.begin(playOf(game, this.tuning.timing()), "over", true);
      this.resultOpenState.set(true);
    } else {
      this.pausedOn(game, { relaxed, reported: true });
    }
    return true;
  }

  /**
   * Returns the rules' game in play, for a bug report to carry. The play
   * changes it in place, so a caller copies what it keeps.
   */
  game(): Game {
    return this.play.field.game;
  }

  /**
   * Reads a frame's events into the shell: the game shown anew, the line
   * under the board, what the announcer says of them together, and the
   * game's end.
   */
  private readFrame(events: readonly PlayEvent[]): void {
    this.showAnew(events);
    this.lineState.set(lineAfter(this.lineState(), events));
    const said = describeEvents(events);
    if (said !== null) this.announcer.say(said);
    if (events.some(isSavePoint)) {
      this.savePointsState.update((points) => points + 1);
    }
    if (events.some(({ type }) => type === "over")) this.end();
  }

  /**
   * Takes the game as the rules show it anew, as the scene reads it, and
   * shows it in the shell too where one of a frame's events, none or some,
   * changed something the shell shows, or Relaxed made the game a relaxed
   * one.
   */
  private showAnew(events: readonly PlayEvent[]): void {
    this.now = this.play.gameShown();
    if (
      events.some(showsInShell) ||
      this.now.relaxed !== this.shownState().relaxed
    ) {
      this.shownState.set(this.now);
    }
  }

  /**
   * Ends the game, its score going into the records toward the best it
   * counts for, unless a bug report carried it.
   */
  private end(): void {
    if (!this.reportedState()) {
      const { score, relaxed } = this.play.field.game;
      this.newBestState.set(this.records.recordEnd(score, relaxed));
    }
    this.outcomeState.set("over");
  }

  /**
   * Opens the ended game's card once its time has come, or, while a dialog
   * covers the board, puts that time off by as long as the frame played.
   */
  private waitForResult(playedMs: number): void {
    if (this.resultAt === null) return;
    if (this.covered()) {
      this.resultAt = playMsOf(this.resultAt + playedMs);
    } else if (this.playMs() >= this.resultAt) {
      this.openResult();
    }
  }

  /** Opens the ended game's card, with the `best` sound on a new best. */
  private openResult(): void {
    this.resultAt = null;
    this.resultOpenState.set(true);
    if (this.newBestState()) this.cued.push("best");
  }

  /**
   * Counts a frame's time toward the next number of the count back into
   * play, with the `count` sound for each, and goes on with the game, saying
   * so, once it is done.
   */
  private countFor(deltaMs: number): void {
    const step = this.count.advance(deltaMs);
    if (step === null) return;
    if (step === "number") {
      this.cued.push("count");
      return;
    }
    this.cued.push("resume");
    this.announcer.say(describeResume());
  }

  /**
   * Puts a game's play on the board at a stage, as each game begins,
   * leaving nothing of the last: its commands, its count or its card. It is
   * the player's own unless `reported` says a bug report carried it.
   */
  private begin(play: FuzzDumpPlay, outcome: RunStage, reported = false): void {
    this.play = play;
    this.reportedState.set(reported);
    this.queued.length = 0;
    this.relaxedHanded = false;
    this.count.stop();
    this.now = play.gameShown();
    this.shownState.set(this.now);
    this.lineState.set(null);
    this.outcomeState.set(outcome);
    this.resultAt = null;
    this.endTiming = null;
    this.resultOpenState.set(false);
    this.newBestState.set(false);
    this.began();
  }

  /**
   * Puts a game on the board, paused, hands it Relaxed on or off, and says
   * so: the player's own unless `reported` says a bug report carried it.
   */
  private pausedOn(
    game: Game,
    {
      relaxed,
      reported,
    }: { readonly relaxed: boolean; readonly reported: boolean },
  ): void {
    this.begin(playOf(game, this.tuning.timing()), "paused", reported);
    this.handRelaxed(relaxed);
    this.announcer.say(describePause(game.score));
  }

  /**
   * Hands the play Relaxed on or off, for the next frame to take, where it
   * was last handed otherwise.
   */
  private handRelaxed(on: boolean): void {
    if (on === this.relaxedHanded) return;
    this.relaxedHanded = on;
    this.queued.push({ type: "relax", on });
  }

  /** Returns whether the play takes a command of the game now, for the next frame to hand it. */
  private takes(command: Command): boolean {
    switch (command.type) {
      case "letGo":
        return true;
      case "hold":
        return this.outcomeState() === "playing";
      case "relax":
        return false;
      default:
        return this.moving();
    }
  }

  /** Returns the play of a new game, from the next run's seed. */
  private create(): FuzzDumpPlay {
    return startPlay(this.numbers.next().seed, this.tuning.timing());
  }
}
