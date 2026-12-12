import {
  Injectable,
  type WritableSignal,
  computed,
  inject,
  signal,
} from "@angular/core";
import { levelAt } from "@fz/core/levels";
import { hasEnded } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { RunLifecycle, speedQuestion } from "@fz/game-ui/run_lifecycle";
import { GameViewportService } from "@fz/game-ui/viewport";
import type { ConfirmRequest } from "@fz/ui/confirm";
import { fireBolts } from "../../rules/paddle/bolts";
import {
  type Field,
  createField,
  launch as launchBalls,
  reshapeField,
} from "../../rules/field/field";
import { parseLevel } from "../../rules/levels/levels";
import {
  type Run,
  catchUp,
  createRun,
  gainedLifeByPoints,
  levelSeed,
  pause,
  resume,
  startLevel,
} from "../../rules/run/run";
import { type LevelTally, pointsOf, tallyOf } from "../../rules/field/scoring";
import {
  type SavedGame,
  type TakenUp,
  saveGame,
  takeUpField,
} from "../../rules/run/saved_game";
import {
  type FieldMoment,
  type ReportedPlay,
  layMoment,
  reportPlay,
} from "../../rules/run/report_state";
import { SPEED_INFO, type Speed } from "../../rules/speed";
import { type StarId, starsWon } from "../../rules/run/stars";
import { FIELD_HEIGHT } from "../../rules/tuning";
import type { FieldCommand } from "../../view/steering/controls";
import type { FieldFrame } from "../../view/field/frame";
import { LevelPlay } from "../../view/level_play";
import type { PlayerSteer } from "../../view/steering/steering";
import { clearedDelayMs, resultDelayMs } from "../../view/effects/timing";
import { SettingsService } from "../settings/settings.service";
import { ProgressService } from "../stats/progress.service";
import { StarsService } from "../stats/stars.service";
import { StatsService } from "../stats/stats.service";
import { GAME_LEVELS } from "../tokens";
import { GameAnnouncements } from "./game_announcements";
import { HudProjection } from "./hud_projection";

/** What is asked before a reported game is loaded over one in progress. */
const LOAD_QUESTION: ConfirmRequest = {
  title: "Load this game?",
  message: "You'll lose the game in progress.",
  confirmLabel: "Load",
  tone: "danger",
};

/**
 * Plays the game: holds the run and the level in play's field, moves the
 * field on by the time the board's frames take, steered as the player
 * steers, launches, fires, pauses and starts levels and runs as the player
 * asks, says what happened, and keeps the records, the levels cleared and
 * the stars won.
 *
 * The run is a signal, which changes only when the field comes to
 * something the run takes: points, a life, a clearing. The field changes
 * 120 times a second, so no signal holds it; the scene reads it through
 * {@link frame}, and {@link HudProjection} copies what the shell displays
 * into signals only when it changes.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly viewport = inject(GameViewportService);
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));
  private readonly levels = inject(GAME_LEVELS);
  private readonly settings = inject(SettingsService);
  private readonly stats = inject(StatsService);
  private readonly progress = inject(ProgressService);
  private readonly stars = inject(StarsService);

  private readonly runState = signal<Run>(
    this.create(this.settings.settings().speed, 1),
  );
  private readonly hud = new HudProjection({
    run: this.runState,
    levels: this.levels,
    settings: this.settings.settings,
    bestForSpeed: (speed) => this.stats.stats().speeds[speed].best,
    starsHeldBy: (id) => this.stars.heldBy(id),
  });
  private readonly announcements = new GameAnnouncements((words) => {
    this.announcer.say(words);
  });

  /** The level in play: its field, stepped in place, and the beats its play waits out. */
  private levelPlay = new LevelPlay(this.fieldOf(this.runState()));
  /** The height the board has room for, which the field takes whenever its ball waits to be served. */
  private heightAsked = FIELD_HEIGHT;

  private readonly clearedOpenState = signal(false);
  private readonly tallyState = signal<LevelTally | null>(null);
  private readonly newStarsState = signal<readonly StarId[]>([]);
  private readonly resultOpenState = signal(false);
  private readonly resultClosedState = signal(false);
  private readonly newBestState = signal(false);
  private readonly chimesState = signal(0);
  private readonly ballSpeedScaleState = signal(1);

  /** The run on the board. */
  readonly run = this.runState.asReadonly();
  /** The level in play, or the last one cleared. @see HudProjection.level */
  readonly level = this.hud.level;
  /** The level after the one in play, or null after the last. @see HudProjection.levelAfter */
  readonly levelAfter = this.hud.levelAfter;
  /** The brick kinds in the level, marked where first introduced. @see HudProjection.kindsHere */
  readonly kindsHere = this.hud.kindsHere;
  /** The streak the level's third star asks for. @see HudProjection.mark */
  readonly mark = this.hud.mark;
  /** The stars held by the level in play. @see HudProjection.starsHeld */
  readonly starsHeld = this.hud.starsHeld;
  /** The capsules that can fall in the level at the run's speed. @see HudProjection.capsulesHere */
  readonly capsulesHere = this.hud.capsulesHere;
  /** The run's speed. @see HudProjection.speed */
  readonly speed = this.hud.speed;
  /** The Custom ball speed percentage while the run is at Custom, else null. @see HudProjection.customPercent */
  readonly customPercent = this.hud.customPercent;
  /** The run's points so far. @see HudProjection.score */
  readonly score = this.hud.score;
  /** The lives the run has left. @see HudProjection.lives */
  readonly lives = this.hud.lives;
  /** The lives waiting behind the one in play or on the paddle. @see HudProjection.livesWaiting */
  readonly livesWaiting = this.hud.livesWaiting;
  /** The score for the next extra life, or null when at the life cap. @see HudProjection.nextLifeAt */
  readonly nextLifeAt = this.hud.nextLifeAt;
  /** The best score at the run's speed. @see HudProjection.best */
  readonly best = this.hud.best;
  /** Where the run stands. @see HudProjection.outcome */
  readonly outcome = this.hud.outcome;
  /** Whether the run has ended, lost or won. @see HudProjection.ended */
  readonly ended = this.hud.ended;
  /** Whether a run is in progress, which a new game would lose. @see HudProjection.inProgress */
  readonly inProgress = this.hud.inProgress;
  /** Whether a ball waits on the paddle to be served. @see HudProjection.serving */
  readonly serving = this.hud.serving;
  /** Whether the serve's guide is showing. @see HudProjection.aiming */
  readonly aiming = this.hud.aiming;
  /** The active streak score multiplier. @see HudProjection.multiplier */
  readonly multiplier = this.hud.multiplier;
  /** The bricks broken since the paddle last met a ball or the last ball was lost. @see HudProjection.streak */
  readonly streak = this.hud.streak;
  /** The longest streak reached on the current level. @see HudProjection.bestStreak */
  readonly bestStreak = this.hud.bestStreak;
  /** The active timed or held effects shown in the field's tags. @see HudProjection.effectsInPlay */
  readonly effectsInPlay = this.hud.effectsInPlay;
  /** How tall the field in play is, in field units. @see HudProjection.fieldHeight */
  readonly fieldHeight = this.hud.fieldHeight;

  /** Whether the run just ended set a new best score at its speed. */
  readonly newBest = this.newBestState.asReadonly();

  /**
   * How many times the game has called for the chime since the page
   * loaded: for a life a run's points brought, and for a new best as its
   * card opens.
   */
  readonly chimes = this.chimesState.asReadonly();

  /** How fast the balls go against the speed's own, as `setBallSpeedScale()` set it. */
  readonly ballSpeedScale = this.ballSpeedScaleState.asReadonly();

  /**
   * Whether a press may hold a waiting ball's serve to aim it, rather than
   * launch at once: while the run is ready or playing and the board is
   * drawn.
   */
  readonly mayAim = computed(() => {
    const outcome = this.runState().outcome;
    return (outcome === "ready" || outcome === "playing") && this.drawn();
  });

  /** Whether the card over a cleared level is showing, which opens once its last shards have flown. */
  readonly clearedOpen = this.clearedOpenState.asReadonly();

  /** How the last level cleared added up, for its card, or null until a level of this run is cleared. */
  readonly tally = this.tallyState.asReadonly();

  /**
   * The stars the last level cleared won that it didn't hold before, in the
   * order they are shown, for its card; none until a level of this run is
   * cleared.
   */
  readonly newStars = this.newStarsState.asReadonly();

  /** Whether the card over an ended run is showing, which opens once the last ball has faded. */
  readonly resultOpen = this.resultOpenState.asReadonly();

  /**
   * Whether the card over an ended run has been put away, leaving the board
   * to look at, from which another run starts at a key.
   */
  readonly resultClosed = this.resultClosedState.asReadonly();

  /**
   * Moves the field on by the time a frame took, as often as the time holds
   * a step, steered and aimed as the player steers and aims it, says the
   * aim as the guide shows and again as the keys end a turn of it, and
   * takes what it came to into the run; or, with the level cleared or the
   * run ended, opens the card it waits for once its time has run. A paused
   * level stays as it is.
   */
  tick(deltaMs: number, steer: Readonly<PlayerSteer>): void {
    const outcome = this.runState().outcome;
    switch (outcome) {
      case "ready":
      case "playing":
        this.playOn(deltaMs, steer);
        break;
      case "cleared":
        this.openAfter(deltaMs, clearedDelayMs, this.clearedOpenState);
        break;
      case "over":
      case "won":
        if (
          this.openAfter(deltaMs, resultDelayMs, this.resultOpenState) &&
          this.newBestState()
        ) {
          this.chime();
        }
        break;
      case "paused":
        break;
    }
    if (outcome !== "ready" && outcome !== "playing") {
      this.hud.setAiming(false);
    }
    this.fitField();
    this.announcements.flush();
  }

  /**
   * Returns the field to draw, as the game now stands: one record for each
   * level, written again as the field moves on, so drawing a frame
   * allocates nothing.
   */
  frame(): FieldFrame {
    return this.levelPlay.frame();
  }

  /** Does what a key, a click or a tap on the board asks. */
  override command(command: FieldCommand): void {
    if (command === "launch") {
      this.launch();
    } else {
      super.command(command);
    }
  }

  /**
   * Serves the ball waiting on the paddle, starting a new run's first level
   * and saying which it is, lets go of the balls it caught, or fires its
   * laser, once the board is drawn; at any other stage, does as Enter does:
   * goes on with a paused run, or to the next level, or starts another run
   * once an ended one's card is put away.
   */
  launch(): void {
    const outcome = this.runState().outcome;
    if (outcome !== "ready" && outcome !== "playing") {
      this.go();
    } else if (this.drawn()) {
      const field = this.levelPlay.field;
      if (outcome === "ready") {
        this.stats.recordStart(this.runState().speed);
        this.runState.update(startLevel);
        this.announcements.sayLevel(this.level(), field.needed);
      }
      launchBalls(field);
      fireBolts(field);
      this.hud.setServing(field.state === "serve");
    }
  }

  /** Pauses the level in play, and says so. */
  pause(): void {
    const before = this.runState();
    const after = pause(before);
    if (after === before) return;
    this.runState.set(after);
    this.announcements.sayPause(after);
  }

  /** Goes on with a paused level, once the board is drawn, and says so. */
  resume(): void {
    if (!this.drawn()) return;
    const before = this.runState();
    const after = resume(before);
    if (after === before) return;
    this.runState.set(after);
    this.announcements.sayResume();
  }

  /**
   * Goes on to the level after the one just cleared, as Enter, a launch key
   * or a tap on the field asks.
   */
  protected override nextStage(): void {
    this.nextLevel();
  }

  /**
   * Goes on to the level after the one just cleared, once its card is
   * showing and the board is drawn, and says which it is.
   */
  nextLevel(): void {
    const before = this.runState();
    if (
      before.outcome !== "cleared" ||
      !this.clearedOpenState() ||
      !this.drawn()
    ) {
      return;
    }
    const after = startLevel(before);
    this.showField(after);
    this.runState.set(after);
    this.announcements.sayLevel(this.level(), this.levelPlay.field.needed);
  }

  /**
   * Starts a new run at the level the last one started at, asking first if
   * one is under way, and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    return this.startAt(this.runState().firstLevel);
  }

  /**
   * Starts a new run at a level, asking first if one is under way, and
   * resolves to whether it did.
   */
  async startAt(level: number): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.begin(this.create(this.runState().speed, level));
    return true;
  }

  /**
   * Starts a run at another speed, and keeps it in the settings, asking
   * first if one is under way, and resolves to whether it did.
   */
  async changeSpeed(speed: Speed): Promise<boolean> {
    const question = speedQuestion(SPEED_INFO[speed].name);
    if (!(await this.mayLoseRun(question))) return false;
    this.settings.update({ speed });
    this.begin(this.create(speed, this.runState().firstLevel));
    return true;
  }

  /** Starts a new run at the level an ended run reached, as its card offers. */
  tryAgain(): void {
    const run = this.runState();
    if (hasEnded(run.outcome)) this.begin(this.create(run.speed, run.level));
  }

  /**
   * Returns the run under way and its level's field as storage keeps them,
   * or null for a run with nothing to keep.
   */
  saved(): SavedGame | null {
    return saveGame(this.runState(), this.levelPlay.field, this.levels);
  }

  /**
   * Returns the run and the level in play as a bug report takes them, at
   * once: as the saved game keeps them, with the field's moment beyond it.
   */
  reported(): ReportedPlay {
    return reportPlay(this.runState(), this.levelPlay.field, this.levels);
  }

  /**
   * Takes up a run where storage kept it, paused, with its bricks as they
   * were and the ball on the paddle, and says so.
   */
  takeUp({ run, field }: TakenUp): void {
    this.numbers.takeUp(run.id);
    this.begin(run);
    takeUpField(this.levelPlay.field, field, run);
    this.hud.setBestStreak(this.levelPlay.field.bestStreak);
    this.announcements.sayTakenUp(run, this.level());
  }

  /**
   * Takes up a run a bug report carried, paused, as `takeUp()` does, at the
   * ball's speed the report's debug menu tuned, with its field's moment
   * laid on, and a Custom run at the report's Custom speed, asking first if
   * a run is in progress; resolves to whether it did.
   *
   * With no moment, as for a report trimmed to fit its link or one of a
   * level just cleared, the ball waits on the paddle, and a Custom run
   * keeps the player's Custom speed, which the report's settings name.
   */
  async takeUpReported(
    takenUp: TakenUp,
    moment: FieldMoment | null,
    ballSpeedScale: number,
  ): Promise<boolean> {
    if (!(await this.mayLoseRun(LOAD_QUESTION))) return false;
    this.setBallSpeedScale(ballSpeedScale);
    this.takeUp(takenUp);
    if (!moment) return true;
    const field = this.levelPlay.field;
    layMoment(field, moment);
    if (takenUp.run.speed === "custom") {
      this.setCustomPercent(moment.customPercent);
    }
    this.fitField();
    this.hud.syncField(field);
    return true;
  }

  /**
   * Asks for the field to be a height tall, as the board has room for,
   * which it becomes at once if its ball waits to be served, else as the
   * next one does.
   */
  setFieldHeight(height: number): void {
    this.heightAsked = height;
    this.fitField();
  }

  /**
   * Sets how fast the ball goes at Custom, as a percent of Normal's, and
   * keeps it: a Custom run's ball takes it at once.
   */
  setCustomPercent(customPercent: number): void {
    this.settings.update({ customPercent });
    this.levelPlay.field.customPercent = customPercent;
  }

  /**
   * Scales how fast the balls go against the speed's own, on the field in
   * play and every one after it, for the debug menu.
   */
  setBallSpeedScale(scale: number): void {
    this.ballSpeedScaleState.set(scale);
    this.levelPlay.field.ballSpeedScale = scale;
  }

  /** Puts away the card over an ended run, leaving the board to look at. */
  closeResult(): void {
    this.resultOpenState.set(false);
    this.resultClosedState.set(true);
  }

  /**
   * Steps the field by a frame's time, hears what happened and takes it
   * into the run, then, with the level still in play, serves again once a
   * lost ball's beat has run.
   */
  private playOn(deltaMs: number, steer: Readonly<PlayerSteer>): void {
    const field = this.levelPlay.field;
    const needed = field.needed;
    this.levelPlay.advance(deltaMs, steer, this.announcements.hear);
    const showsGuide = this.levelPlay.frame().guide !== null;
    this.announcements.noteAim({
      shows: showsGuide,
      turnEnded: steer.turnEnded,
      alreadyShown: this.hud.aiming(),
      field,
    });
    this.hud.setAiming(showsGuide);
    this.announcements.noteFewLeft(needed, field.needed);
    this.takeIn(catchUp(this.runState(), field));
    if (this.runState().outcome === "playing") {
      this.levelPlay.serveAfterLoss(deltaMs);
    }
    this.hud.syncField(field);
  }

  /**
   * Takes the run the field brought it to, keeps the records, and gathers
   * what to say of the change: the end of a run lost, rather than
   * its last ball; else the lives gained and lost, then a clearing or a win,
   * and the stars it won.
   */
  private takeIn(after: Run): void {
    const before = this.runState();
    if (after === before) return;
    this.runState.set(after);
    if (after.outcome === "over") {
      this.end(after);
      return;
    }
    if (gainedLifeByPoints(before, after)) this.chime();
    this.announcements.noteLives(before, after);
    if (after.outcome === "cleared") {
      this.levelPlay.startCardWait();
      const tally = tallyOf(this.levelPlay.field);
      this.tallyState.set(tally);
      this.keepCleared(after, tally);
      this.announcements.noteCleared(after);
      this.announcements.noteStarsWon(this.newStarsState());
    } else if (after.outcome === "won") {
      this.keepCleared(after, tallyOf(this.levelPlay.field));
      this.end(after);
      this.announcements.noteStarsWon(this.newStarsState());
    }
  }

  /**
   * Keeps a level cleared, which opens the next, its points if they are its
   * best, and the stars its play won.
   */
  private keepCleared(run: Run, tally: LevelTally): void {
    const id = this.level().data.id;
    this.progress.recordCleared(id);
    this.stats.recordLevel(id, run.speed, pointsOf(tally));
    this.newStarsState.set(
      this.stars.recordWon(id, starsWon(this.levelPlay.field)),
    );
  }

  /** Keeps an ended run's score and reach, and says how it ended. */
  private end(run: Run): void {
    this.levelPlay.startCardWait();
    const newBest = this.stats.recordEnd(run);
    this.newBestState.set(newBest);
    this.announcements.noteEnd(run, newBest);
  }

  /** Calls for the chime, which the scene plays. */
  private chime(): void {
    this.chimesState.update((chimes) => chimes + 1);
  }

  /**
   * Opens a card once its wait, with motion or without, has run since the
   * level was cleared or the run ended, and returns whether it opened now.
   */
  private openAfter(
    deltaMs: number,
    delayMs: (motion: boolean) => number,
    card: WritableSignal<boolean>,
  ): boolean {
    const waitMs = delayMs(this.viewport.allowsMotion());
    if (!this.levelPlay.countCardWait(deltaMs, waitMs)) return false;
    card.set(true);
    return true;
  }

  /** Returns a new run at a speed, waiting at a level for its first serve. */
  private create(speed: Speed, level: number): Run {
    return createRun({
      ...this.numbers.next(),
      speed,
      lastLevel: this.levels.length,
      level,
    });
  }

  /**
   * Returns the field of a run's level in play, its ball waiting on the
   * paddle, at the Custom speed the settings keep.
   */
  private fieldOf(run: Run): Field {
    const field = createField(parseLevel(levelAt(this.levels, run.level)), {
      speed: run.speed,
      seed: levelSeed(run),
    });
    field.customPercent = this.settings.settings().customPercent;
    return field;
  }

  /** Puts a new run on the board, at its first level, laid out before the run is. */
  private begin(run: Run): void {
    this.showField(run);
    this.runState.set(run);
    this.tallyState.set(null);
    this.newStarsState.set([]);
    this.newBestState.set(false);
    this.resultOpenState.set(false);
    this.resultClosedState.set(false);
    this.began();
  }

  /** Lays out the run's level in play on a new field, with nothing of the last one left. */
  private showField(run: Run): void {
    this.levelPlay = new LevelPlay(this.fieldOf(run));
    this.levelPlay.field.ballSpeedScale = this.ballSpeedScaleState();
    this.fitField();
    this.hud.syncField(this.levelPlay.field);
    this.clearedOpenState.set(false);
  }

  /** Makes the field the height asked for, if its ball waits to be served. */
  private fitField(): void {
    const field = this.levelPlay.field;
    reshapeField(field, this.heightAsked);
    this.hud.setFieldHeight(field.height);
  }
}
