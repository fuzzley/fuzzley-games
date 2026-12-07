import {
  DestroyRef,
  Injectable,
  type WritableSignal,
  computed,
  inject,
  signal,
} from "@angular/core";
import { keysOf } from "@fz/core/records";
import { hasEnded } from "@fz/core/run";
import { RunNumbers } from "@fz/core/run_numbers";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { RunLifecycle, speedQuestion } from "@fz/game-ui/run_lifecycle";
import { GameViewportService } from "@fz/game-ui/viewport";
import type { Viewport } from "@fz/phaser/layout";
import type { ConfirmRequest } from "@fz/ui/confirm";
import {
  type EndMarks,
  describePause,
  describeResume,
  describeTakenUp,
  describeWave,
} from "../../rules/run/describe";
import { waveToPlay } from "../../rules/waves/endless";
import {
  type Field,
  type PlayerSetup,
  fieldFor,
  reshapeField,
} from "../../rules/field/field";
import {
  type FieldMoment,
  layMoment,
  momentOf,
} from "../../rules/field/moment";
import { rocksLeft } from "../../rules/rocks/rocks";
import { sectorSpans } from "../../rules/run/progress";
import {
  type Run,
  createRun,
  hasClearedAll,
  isInProgress,
  nextWave,
  pause,
  resume,
  waveStart,
} from "../../rules/run/run";
import {
  type SavedGame,
  type TakenUp,
  saveGame,
  takeUpField,
} from "../../rules/run/saved_game";
import { aboard } from "../../rules/ship/pilots";
import { STILL, type Steer, thrustOf } from "../../rules/ship/ship";
import { SPEED_INFO, type Speed } from "../../rules/speed";
import { recordsOf } from "../../rules/run/stats";
import type { Torus } from "../../rules/torus";
import { FIELD_SHORT_SIDE } from "../../rules/tuning";
import {
  type Wave,
  type WaveEntry,
  isEndless,
  opensEndless,
  waveEntryOf,
} from "../../rules/waves/waves";
import { type Feel, fieldTuning, tuneField } from "../../view/debug_tuning";
import { type BoardSetting, fieldShape } from "../../view/field/field_metrics";
import { constellationAt } from "../../view/field/specks";
import { hasLodestone } from "../../view/effects/audio/field_sounds";
import { placeOfSector } from "../../view/places/places";
import type { FieldFrame } from "../../view/field/frame";
import { RunFrames } from "../../view/run_frames";
import { type RunState, newRunState, withFrame } from "../../view/run_state";
import { WavePlay } from "../../view/wave_play";
import type { ReadGame } from "../bug_report/reported_game";
import { SettingsService } from "../settings/settings.service";
import { ProgressService } from "../stats/progress.service";
import { StatsService } from "../stats/stats.service";
import { GAME_WAVES, TUNING } from "../tokens";
import { HapticsService } from "./haptics.service";
import { describeSector, sectorCardOf } from "./sector_card";

/** The field's shape before the board says what room it has: a square of the short side. */
const FIRST_TORUS: Torus = {
  width: FIELD_SHORT_SIDE,
  height: FIELD_SHORT_SIDE,
};

/** What loading a reported run asks before it throws away one in progress, as Solitaire asks. */
const LOAD_QUESTION: ConfirmRequest = {
  title: "Load this game?",
  message: "You'll lose the game in progress.",
  confirmLabel: "Load",
  tone: "danger",
};

/** Describes a run a bug report carried, as the game takes it up: one with a run to take up. */
export type ReportedRun = Pick<ReadGame, "moment" | "torus" | "tuning"> & {
  readonly takenUp: TakenUp;
};

/** Describes a run a bug report carried before its first wave was flown, as the game starts it. */
export type ReportedRunStart = Pick<ReadGame, "torus" | "tuning"> & {
  readonly start: NonNullable<ReadGame["start"]>;
};

/**
 * Plays the game: holds the run and the wave in play's field, moves the field
 * on by the time the board's frames take, steered as the player steers, and
 * takes what each frame came to into the run, pauses, goes on and starts
 * waves and runs as the player asks, shapes each field to the board's room,
 * says what happened, buzzes the phone as a hit knocks one of the crew loose
 * or ends the run, or a wave is cleared, and keeps the records and the
 * sectors reached, but for a run flown on numbers the debug menu tuned.
 *
 * One card lies between waves, the Cleared card, and one press goes on from
 * it: a flight key or a press on the field lays the next wave out and is its
 * first move. A wave at the start of the run or of a sector waits under the
 * sector's card instead, until a fresh move.
 *
 * The run and what is its own are one signal, replaced whole as each run
 * begins, which changes only when the field comes to something the run
 * takes, points, one of the crew, a stray, a clearing, a card, as the Cleared
 * card's sum counts up, and as the face or the fur of the pilot at the
 * controls changes, which in play may be several times a second. The field
 * changes 120 times a second, so no signal holds it; the scene reads it
 * through {@link frame}, and what the shell shows of it is copied into the
 * run's state only when it changes.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly viewport = inject(GameViewportService);
  private readonly numbers = new RunNumbers(inject(GAME_RANDOM));
  private readonly waves = inject(GAME_WAVES);
  private readonly stats = inject(StatsService);
  private readonly progress = inject(ProgressService);
  private readonly settings = inject(SettingsService);
  private readonly tuner = inject(TUNING);
  private readonly haptics = inject(HapticsService);

  /** The field's shape for the board's room, which a wave takes as it starts. */
  private torus = FIRST_TORUS;
  /** The field's shape for the board's room as it last gave it, which a new run takes once a forced one is let go. */
  private roomTorus = FIRST_TORUS;
  /**
   * Whether the field's shape is one a reported run forced, which the
   * board's room leaves as it is until a new run begins.
   */
  private forced = false;
  /**
   * What the player held as the last frame was handed over, which a new
   * wave's ship takes as held.
   */
  private readonly held: Steer = { ...STILL };
  /** What is the run on the board's own, replaced whole as each run begins. */
  private readonly runState: WritableSignal<RunState>;
  /** The wave in play: its field, stepped in place, and the beat before a card. */
  private wavePlay: WavePlay;
  /** What each frame of the wave in play comes to in the run, and what to say of it. */
  private readonly runFrames = new RunFrames(this.waves);
  /** The waves each sector spans, Endless last, which the sector's card names. */
  private readonly spans = sectorSpans(this.waves);
  /**
   * Whether a key or a press on the board asked to go on since the last
   * frame, which a run it starts, or a sector's first wave it goes on to,
   * holds as no move.
   */
  private pressedGo = false;
  /**
   * Whether the next frame lays the wave in play out again, with what it
   * holds, as a key or a press laid it out under a sector's card: still
   * held then, it is no move there, so the card shows until a fresh one.
   */
  private holdThePress = false;

  /** The run on the board. */
  readonly run = computed(() => this.runState().run);

  /**
   * The number of the wave in play, or the last one cleared, so the wave's
   * entry changes only with it.
   */
  private readonly waveNumber = computed(() => this.run().wave);

  /** The wave in play, or the last one cleared. */
  readonly wave = computed(() => this.waveEntry(this.waveNumber()));

  /** The run's speed, which changes only as a new run begins. */
  readonly speed = computed(() => this.run().speed);

  /** The run's points so far. */
  readonly score = computed(() => this.run().score);

  /** Who is at the controls, in tow and at home, as the field last left them. */
  readonly crew = computed(() => this.run().crew);

  /** How many of the crew are aboard, the one at the controls among them, as the field last left them. */
  readonly aboard = computed(() => aboard(this.crew()));

  /**
   * The pilots of the crew knocked loose out on the wave in play's field,
   * not yet caught again or gone home, the last knocked first.
   */
  readonly loose = computed(() => this.runState().loose);

  /**
   * How many times what is scored scores, by static's step on the wave in
   * play: 1 once the run is over.
   */
  readonly multiplier = computed(() => this.runState().multiplier);

  /** Static's step on the wave in play, from 0 at ×1 to full: 0 once the run is over. */
  readonly step = computed(() => this.runState().step);

  /**
   * The face the pilot at the controls shows, as the wave in play's field
   * shows it, by the rule the pod's painter draws it by (the view's
   * `faceOf()`): at rest with no one at the controls.
   */
  readonly face = computed(() => this.runState().face);

  /**
   * How far the pilot's fur is lifted, as the wave in play's field shows it,
   * by the rule the pod's painter lifts it by (the view's `liftOf()`):
   * static's multiplier less one, from 0 at ×1 to 3 at ×4, at full static
   * too.
   */
  readonly lift = computed(() => this.runState().lift);

  /** The best score at the run's speed, as of the last run that ended. */
  readonly best = computed(() => this.stats.stats().speeds[this.speed()].best);

  /** The rules' number the best at the run's speed was made under, as of the last run that ended. */
  readonly bestRules = computed(
    () => this.stats.stats().speeds[this.speed()].bestRules,
  );

  /** Whether the run just ended set a new best score at its speed. */
  readonly newBest = computed(() => this.runState().newBest);

  /**
   * The pilots of the strays the run has brought home, in the order they
   * came, for the result card.
   */
  readonly broughtHome = computed(() => this.runState().broughtHome);

  /**
   * The wave after the one in play, or the last one cleared, which the run
   * goes on to, as the Cleared card names it.
   */
  readonly waveAfter = computed(() => this.waveEntry(this.waveNumber() + 1));

  /** The place the wave after this one is played in, whose bed the scene fetches ahead. */
  readonly placeAfter = computed(() =>
    placeOfSector(this.waveAfter().sector.id),
  );

  /**
   * Whether the wave in play, or the last one cleared, is the last
   * sector's last, after which Endless begins.
   */
  readonly beforeEndless = computed(() =>
    opensEndless(this.wave(), this.waveAfter()),
  );

  /**
   * Whether the run has cleared every written wave, from the first, as the
   * records keep it: never for a run flown on tuned numbers, as no new best
   * is.
   */
  readonly clearedAll = computed(() => this.runState().clearedAll);

  /** What the run's end set, which is said of it as it ends and as its result card opens. */
  readonly endMarks = computed((): EndMarks => ({
    newBest: this.newBest(),
    clearedAll: this.clearedAll(),
  }));

  /** The sector the run started in, which trying again starts at. */
  readonly firstSector = computed(
    () => this.waveEntry(this.run().firstWave).sector,
  );

  /** Where the run stands. */
  readonly outcome = computed(() => this.run().outcome);

  /**
   * Whether the run has ended, the pod hit with no one in tow, its pilot
   * bailing out home.
   */
  readonly ended = computed(() => hasEnded(this.run().outcome));

  /**
   * Whether a run is in progress, which a new game would lose: a wave under
   * way, paused or just cleared, or one waiting for its first move after a
   * wave cleared.
   */
  readonly inProgress = computed(() => isInProgress(this.run()));

  /**
   * Whether the card over a cleared wave is showing, which opens once its
   * last shards have flown.
   */
  readonly clearedOpen = computed(() => this.runState().clearedOpen);

  /**
   * How the last wave cleared added up, for its card, or null until a wave
   * of this run is cleared.
   */
  readonly tally = computed(() => this.runState().tally);

  /**
   * How far the Cleared card's sum has counted up since the card opened, in
   * milliseconds: whole at once where motion is unwelcome.
   */
  readonly tallyMs = computed(() => this.runState().tallyMs);

  /** The wave the run started at, which a new run's card opens. */
  private readonly firstWave = computed(() => this.run().firstWave);

  /**
   * The card over the wave in play while it waits for its first move at the
   * start of the run or of a sector, or null for none, as over a wave gone
   * on to within a sector.
   */
  readonly sectorCard = computed(() =>
    this.outcome() === "ready"
      ? sectorCardOf(
          this.spans,
          this.wave(),
          this.waveNumber() === this.firstWave(),
        )
      : null,
  );

  /**
   * Whether the card over an ended run is showing, which opens once the
   * pod's burst has faded and its pilot has floated off.
   */
  readonly resultOpen = computed(() => this.runState().resultOpen);

  /**
   * Whether the card over an ended run has been put away, leaving the board
   * to look at, from which another run starts at a key.
   */
  readonly resultClosed = computed(() => this.runState().resultClosed);

  constructor() {
    super();
    // Made here, once every field above is, so no field's place among them
    // decides what the first run's field is laid out with.
    const run = this.create(this.settings.settings().speed, 1);
    this.wavePlay = this.playOf(run);
    this.runState = signal(newRunState(run));
    this.sayCard();
    inject(DestroyRef).onDestroy(
      this.tuner.onTune(() => {
        this.retune();
      }),
    );
  }

  /**
   * Moves the field on by the time a frame took, steered as the player
   * steers it, starting the wave at the player's first move, takes what it
   * came to into the run and the records, buzzing the phone as it calls
   * for; or, with the wave cleared or the run ended, opens the card it waits
   * for once its time has run. A paused wave stays as it is.
   */
  tick(deltaMs: number, steer: Readonly<Steer>): void {
    Object.assign(this.held, steer);
    this.pressedGo = false;
    if (this.holdThePress) {
      this.holdThePress = false;
      this.wavePlay = this.playOf(this.run());
    }
    const before = this.runState();
    const change = this.runFrames.advance(
      this.wavePlay,
      before.run,
      deltaMs,
      steer,
      this.viewport.allowsMotion(),
    );
    let after = withFrame(before, change, this.tuner.retuned());
    if (change.run !== null) after = this.keep(before.run, after);
    if (after !== before) this.runState.set(after);
    if (change.buzz !== null) this.haptics.buzz(change.buzz);
    this.sayNews();
  }

  /**
   * Returns the field to draw, as the game now stands: one record for each
   * wave, written again as the field moves on, so drawing a frame
   * allocates nothing.
   */
  frame(): FieldFrame {
    return this.wavePlay.frame();
  }

  /**
   * Returns whether the ship in play thrusts while its wave plays on, as
   * the field last stepped, which the thrust's hum follows: not while the
   * wave waits, is paused or is over.
   */
  thrusting(): boolean {
    const { ship } = this.wavePlay.field;
    return this.outcome() === "playing" && ship !== null && thrustOf(ship) > 0;
  }

  /**
   * Returns whether a lodestone is on the field while its wave plays on,
   * as the field last stepped, which the lodestone's hum follows: not while
   * the wave waits, is paused or is over.
   */
  lodestoneHums(): boolean {
    return this.outcome() === "playing" && hasLodestone(this.wavePlay.field);
  }

  /**
   * Pauses the wave in play, stretched to the board's room if that changed
   * in play, and says so.
   */
  pause(): void {
    const before = this.run();
    const after = pause(before);
    if (after === before) return;
    reshapeField(this.wavePlay.field, this.torus);
    this.setRun(after);
    this.announcer.say(describePause(after));
  }

  /**
   * Goes on with a paused wave, once the board is drawn, and says so: one
   * taken up before its first move waits for it again, under the sector's
   * card, said too, where the run or a sector starts.
   */
  resume(): void {
    if (!this.drawn()) return;
    const before = this.run();
    const after = resume(before, this.wavePlay.field);
    if (after === before) return;
    this.setRun(after);
    this.holdAPress();
    const resumed = describeResume();
    this.announcer.say(
      this.sectorCard() ? `${resumed} ${this.waitingWords()}` : resumed,
    );
  }

  /**
   * Goes on as a key or a press on the board asks, and minds that it did
   * until the next frame: the key or the press is the first move of the
   * wave it goes on to, but of one it lays out under the sector's card, as
   * it starts a run or goes on to a sector, whose card shows until a fresh
   * move.
   */
  protected override go(): void {
    this.pressedGo = true;
    super.go();
  }

  /**
   * Goes on to the wave after the one just cleared, as a flight key, Enter
   * or a press on the field asks.
   */
  protected override nextStage(): void {
    this.nextWave();
  }

  /**
   * Goes on to the wave after the one just cleared, once its card is
   * showing and the board is drawn, laid out on the board's room to wait
   * for the first move, and says which it is, and the sector it opens, if
   * it opens one.
   */
  nextWave(): void {
    const state = this.runState();
    const before = state.run;
    if (before.outcome !== "cleared" || !state.clearedOpen || !this.drawn()) {
      return;
    }
    const after = nextWave(before);
    this.wavePlay = this.playOf(after);
    const next: RunState = {
      ...state,
      run: after,
      clearedOpen: false,
      tallyMs: 0,
    };
    this.runState.set(this.keep(before, next));
    this.holdAPress();
    this.announcer.say(this.waitingWords());
  }

  /**
   * Starts a new run at the wave the last one started at, asking first if
   * one is under way, and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    return this.startAt(this.run().firstWave);
  }

  /**
   * Starts a new run at a wave, asking first if one is under way, and
   * resolves to whether it did.
   */
  async startAt(wave: number): Promise<boolean> {
    if (!(await this.mayLoseRun())) return false;
    this.begin(newRunState(this.create(this.run().speed, wave)));
    return true;
  }

  /**
   * Starts a new run at a speed, at the wave the last one started at, and
   * keeps the speed in the settings, asking first if a run is under way, and
   * resolves to whether it did.
   */
  async changeSpeed(speed: Speed): Promise<boolean> {
    const question = speedQuestion(SPEED_INFO[speed].name);
    if (!(await this.mayLoseRun(question))) return false;
    this.settings.update({ speed });
    this.begin(newRunState(this.create(speed, this.run().firstWave)));
    return true;
  }

  /** Starts a new run at the wave an ended run started at, as its card offers. */
  tryAgain(): void {
    const run = this.run();
    if (hasEnded(run.outcome)) {
      this.begin(newRunState(this.create(run.speed, run.firstWave)));
    }
  }

  /**
   * Returns the run under way and its wave's field as storage keeps them,
   * or null for a run with nothing to keep.
   */
  saved(): SavedGame | null {
    const { run, broughtHome, tuned } = this.runState();
    return saveGame(run, this.wavePlay.field, this.waves, {
      broughtHome,
      tuned,
    });
  }

  /**
   * Takes up a run where storage kept it, paused, and says so: its field as
   * it was, fitted to the board's room, as a pause is, or a wave kept as not
   * yet begun laid out afresh, waiting for its first move.
   */
  takeUp({ run, field, broughtHome, tuned }: TakenUp): void {
    this.numbers.takeUp(run.id);
    const clearedAll = !tuned && hasClearedAll(run, this.waves.length);
    const taken = field
      ? takeUpField(this.waveOf(run), this.playerSetup(), field, run)
      : undefined;
    const state: RunState = {
      ...newRunState(run, taken?.charge.level),
      tuned,
      broughtHome,
      clearedAll,
    };
    this.begin(this.keep(null, state), taken);
    if (taken) reshapeField(taken, this.torus);
    this.announcer.say(describeTakenUp(run, this.wave()));
  }

  /**
   * Takes the room the board lays the field out in, which the next wave is
   * shaped for. A wave yet to begin is laid out again at once, a paused one
   * stretched to it, and one in play stretched as it pauses; a room that
   * keeps the field's shape changes nothing. While a reported run's shape
   * holds, the room is only noted, for the next run.
   */
  setRoom(viewport: Viewport, board: BoardSetting): void {
    const torus = fieldShape(viewport, board, this.roomTorus);
    this.roomTorus = torus;
    if (this.forced) return;
    const { width, height } = this.torus;
    if (torus.width === width && torus.height === height) return;
    this.torus = torus;
    const run = this.run();
    if (this.yetToBegin()) {
      this.wavePlay = this.playOf(run);
    } else if (run.outcome === "paused") {
      reshapeField(this.wavePlay.field, torus);
    }
  }

  /**
   * Returns the moment of the wave in play's field, what `saved()` leaves
   * out of it, copied as it stands, or null once the run is over.
   */
  moment(): FieldMoment | null {
    return momentOf(this.wavePlay.field);
  }

  /**
   * Returns the field's shape a wave is laid out for: the board's room's,
   * or the one a reported run forced.
   */
  shape(): Torus {
    return this.torus;
  }

  /**
   * Takes up a run a bug report carried, paused, on its field's shape and
   * with its tuning, asking first if one is in progress, and resolves to
   * whether it did.
   *
   * The shape holds through `setRoom()` until a new run begins, and the
   * crew knocked loose show from the next frame, as a paused field's do.
   */
  async takeUpReported(reported: ReportedRun): Promise<boolean> {
    if (!(await this.mayLoseRun(LOAD_QUESTION))) return false;
    this.tuneTo(reported.tuning);
    this.forced = true;
    this.torus = reported.torus;
    this.takeUp(reported.takenUp);
    const { moment } = reported;
    if (moment) {
      layMoment(this.wavePlay.field, moment);
      this.setRun({ ...this.run(), crew: moment.crew });
    }
    return true;
  }

  /**
   * Starts a run a bug report carried before its first wave was flown, as
   * it was reported: at its wave and speed, its field laid out from its
   * seed, on its field's shape and with its tuning, asking first if a run
   * is in progress, and resolves to whether it did.
   *
   * The shape holds through `setRoom()` until a new run begins, as a
   * reported run's does.
   */
  async startReported({
    start,
    torus,
    tuning,
  }: ReportedRunStart): Promise<boolean> {
    if (!(await this.mayLoseRun(LOAD_QUESTION))) return false;
    this.tuneTo(tuning);
    const { wave, speed, seed } = start;
    const run = createRun({ id: this.numbers.next().id, seed, speed, wave });
    this.forced = true;
    this.torus = torus;
    this.begin(newRunState(run));
    return true;
  }

  /** Puts away the card over an ended run, leaving the board to look at. */
  closeResult(): void {
    this.runState.update((state) => ({
      ...state,
      resultOpen: false,
      resultClosed: true,
    }));
  }

  /**
   * Keeps what the change from the run before, or from none for a run taken
   * up, to a run's state brings to the records and the sectors reached, but
   * for a run flown on numbers the debug menu tuned, and returns the state
   * marked with whether the run cleared every written wave and whether its
   * end set a new best.
   */
  private keep(before: Run | null, state: RunState): RunState {
    if (state.tuned) return state;
    const records = recordsOf(before, state.run, this.waves);
    this.progress.record(records);
    const newBest = this.stats.record(records);
    return {
      ...state,
      clearedAll: state.clearedAll || records.clearedAll,
      newBest: records.ended === null ? state.newBest : newBest,
    };
  }

  /**
   * Has the wave in play take the numbers the debug menu tuned: one yet to
   * begin is laid out again with them, as the rocks' speed bears on a fair
   * start, and one under way takes them at once.
   */
  private retune(): void {
    if (this.yetToBegin()) {
      this.wavePlay = this.playOf(this.run());
    } else {
      tuneField(this.wavePlay.field, this.tuner.tuning());
    }
  }

  /** Puts the run on the board as it changed, keeping the rest of its state. */
  private setRun(run: Run): void {
    this.runState.update((state) => ({ ...state, run }));
  }

  /** Says the card over the wave in play as it waits at the start of the run or of a sector, if one shows. */
  private sayCard(): void {
    if (this.sectorCard()) this.announcer.say(this.waitingWords());
  }

  /**
   * Returns what is said of the wave in play as it waits for its first
   * move: which it is, with the sector's card over it, if one shows.
   */
  private waitingWords(): string {
    const card = this.sectorCard();
    const wave = describeWave(this.wave(), rocksLeft(this.wavePlay.field));
    return card ? describeSector(card, wave) : wave;
  }

  /** Says what the frame gathered, all at once, a run's end with what it set. */
  private sayNews(): void {
    const news = this.runFrames.news(this.endMarks());
    if (news !== null) this.announcer.say(news);
  }

  /**
   * Returns a new run at a speed, waiting at a wave for its first move, and
   * lets go of a shape a reported run forced, so its field is laid out on
   * the board's room.
   */
  private create(speed: Speed, wave: number): Run {
    this.forced = false;
    this.torus = this.roomTorus;
    return createRun({ ...this.numbers.next(), speed, wave });
  }

  /**
   * Tunes each number that sets the feel to a tuning's, as the debug menu
   * would, leaving those it holds already as they are.
   */
  private tuneTo(tuning: Feel): void {
    const now = this.tuner.tuning();
    for (const id of keysOf(tuning)) {
      if (now[id] !== tuning[id]) this.tuner.tune(id, tuning[id]);
    }
  }

  /**
   * Returns the play of a run's wave in play, on its field as laid out, in
   * its sector's place, its stars strewn from the run's seed and, in
   * Endless, its constellation laid among them. It says whether the wave
   * is its sector's last, which no Endless wave is.
   */
  private playOf(run: Run, field: Field = this.fieldOf(run)): WavePlay {
    const entry = this.waveEntry(run.wave);
    const constellation = isEndless(entry)
      ? constellationAt(run.seed, run.wave)
      : null;
    return new WavePlay(
      field,
      run.seed,
      constellation,
      placeOfSector(entry.sector.id),
      this.spans.some(({ lastWave }) => lastWave === run.wave),
    );
  }

  /**
   * Returns the field of a run's wave in play, laid out on the board's room
   * and tuned as the debug menu says, its ship waiting for the first move.
   */
  private fieldOf(run: Run): Field {
    return fieldFor(this.waveOf(run), {
      ...waveStart(run),
      ...this.playerSetup(),
      torus: this.torus,
      speed: run.speed,
    });
  }

  /**
   * Returns how a wave's field is set up beyond what its wave, its run and
   * its size say: what the player holds, and the numbers the debug menu
   * tunes.
   */
  private playerSetup(): PlayerSetup {
    return { held: this.held, ...fieldTuning(this.tuner.tuning()) };
  }

  /**
   * Returns a wave of the game by its number, from 1; past the last, one of
   * Endless's, so a run that clears it goes on.
   */
  private waveEntry(wave: number): WaveEntry {
    return waveEntryOf(this.waves, wave);
  }

  /** Returns a run's wave in play, ready to play: an Endless one made from the run's seed. */
  private waveOf(run: Run): Wave {
    return waveToPlay(this.waveEntry(run.wave), run.seed);
  }

  /**
   * Puts a new run on the board, its state replaced whole, so nothing of the
   * last run's reaches it, at its wave laid out, or on a field kept for it,
   * before the run is, and says the card over its wave, if one shows.
   */
  private begin(state: RunState, field: Field = this.fieldOf(state.run)): void {
    this.wavePlay = this.playOf(state.run, field);
    this.runState.set(state);
    this.holdAPress();
    this.began();
    this.sayCard();
  }

  /**
   * Holds the key or the press that laid the wave in play out as no move
   * there, if one did and the wave waits under the sector's card.
   */
  private holdAPress(): void {
    this.holdThePress = this.pressedGo && this.sectorCard() !== null;
  }

  /**
   * Returns whether the wave in play is yet to begin, its field not moved:
   * waiting for its first move, or taken up paused before it.
   */
  private yetToBegin(): boolean {
    return this.wavePlay.field.steps === 0;
  }
}
