import { Injectable, computed, inject, signal } from "@angular/core";
import { levelAt } from "@fz/core/levels";
import { itemAt } from "@fz/core/records";
import { RunLifecycle } from "@fz/game-ui/run_lifecycle";
import { type Square, squareOf } from "../../rules/board/cells";
import type { Hint, Level } from "../../rules/levels/level";
import type { LevelEntry } from "../../rules/levels/levels";
import { encore } from "../../rules/move/encore";
import { carefulMove } from "../../rules/move/hint";
import type { MoveRecord } from "../../rules/move/record";
import { bunchMatesOf, canSwap, goesOff } from "../../rules/move/swap";
import {
  describeCleared,
  describeLevelBegun,
  describeOver,
} from "../../rules/run/describe";
import { describeMove } from "../../rules/run/describe_move";
import {
  type LevelInPlay,
  type Move,
  levelDealt,
  movePlayed,
} from "../../rules/run/saved_game";
import { starsEarned, starsLeftAfter } from "../../rules/run/stars";
import type { BoardPlay } from "../../scene/play_clock";
import type { SoundName } from "../../view/effects/sounds";
import { lowMovesCue, movesLow } from "../../view/idle/low_moves";
import type { BoardCommand } from "../../view/input/commands";
import type { Ring } from "../../view/input/keys";
import type { Picking } from "../../view/input/picking";
import type { Card, RunState } from "../../view/run_state";
import type { PlaySettings } from "../../view/timeline/build";
import type { FeelTuning } from "../../view/timeline/config/feel";
import type { Cleared } from "../../view/timeline/phases/level_end";
import type { SoundCue, Timeline } from "../../view/timeline/timeline";
import { DebugService } from "../debug/debug.service";
import { SettingsService } from "../settings/settings.service";
import { ProgressService } from "../stats/progress.service";
import { RecordsService } from "../stats/records.service";
import { GAME_LEVELS, GAME_RULES } from "../tokens";
import type { Beats } from "./beats";
import { BoardSession, type PreparedMove } from "./board_session";
import {
  LINE_QUESTION,
  LOAD_QUESTION,
  RESTART_QUESTION,
  dealQuestion,
  levelQuestion,
} from "./confirm_questions";
import { LinePlayer } from "./line_player";
import { goalsOf, gridOf, runStateOf, windOf } from "./shown";
import type { ViewKit } from "./view_kit";

/** Describes how a move leaves its level: the encore and the stars of one it cleared, and the card at the level's end; neither for a level that plays on. */
interface Ending {
  readonly cleared: Cleared | null;
  readonly card: Card | null;
}

/** How a move that leaves its level in play ends it: not at all. */
const PLAYS_ON: Ending = { cleared: null, card: null };

/**
 * Plays the game: a level as a run, begun on one of its deals, its moves
 * played by the rules once each and handed to the board to play out on the
 * scene's clock, and what the bar, the card and the grid over the board
 * show of it, kept to the beats of that clock.
 *
 * The announcer says a level begun, each move as it is made, and the card
 * at the level's end as it shows; a level taken up as the page loads goes
 * unsaid, since the page is read then.
 *
 * Nothing pauses: with no clock to stop, looking away lands the move in
 * play at once and puts down the fuzzball held, and coming back finds the
 * board at rest. A swap made while a move plays is kept for when the board
 * rests, and a later one takes its place.
 *
 * The board hands it the view's parts (`useView()`) as it makes each
 * scene, before the scene asks for anything; until then it holds the level
 * in play, and the board nothing.
 */
@Injectable({ providedIn: "root" })
export class GameService extends RunLifecycle {
  private readonly levels = inject(GAME_LEVELS);
  private readonly rules = inject(GAME_RULES);
  private readonly records = inject(RecordsService);
  private readonly progress = inject(ProgressService);
  private readonly playerSettings = inject(SettingsService);
  private readonly debug = inject(DebugService);

  private readonly inPlayState = signal<LevelInPlay>(
    this.dealtAnew(itemAt(this.levels, 0)),
  );
  private readonly beatsState = signal<Beats>(
    this.beatsAtRest(this.inPlayState()),
  );
  /** The square under the ring the keys move, or null before the board has a ring. */
  private readonly ringState = signal<Square | null>(null);
  /** The square of the fuzzball the board shows held between moves, by its index on the screen, or null. */
  private readonly shownHeld = signal<number | null>(null);
  private readonly linePlayer = new LinePlayer();

  /** The level in play: its level, the seed of its deal, the moves made and the game they leave. */
  readonly inPlay = this.inPlayState.asReadonly();

  /** The board of the game in play as the screen shows it, a new value only as a move is made. */
  private readonly grid = computed(() => gridOf(this.inPlayState().game));

  /** Everything the shell shows of the level in play, a new value as a move is made and at each beat of the board's play. */
  readonly state = computed<RunState>(() =>
    runStateOf(this.inPlayState(), this.grid(), this.beatsState()),
  );

  /** The square under the ring the keys move, which the grid over the board keeps the focus on, or null before the board has a ring. */
  readonly ringSquare = this.ringState.asReadonly();

  /** The square of the fuzzball the board shows held, which the grid over the board marks selected, or null while none shows. */
  readonly heldSquare = computed(() => {
    const held = this.shownHeld();
    return held === null ? null : squareOf(held, this.grid().width);
  });

  /** Where the level stands: in play, cleared, or over, its moves run out. */
  readonly outcome = computed(() => this.inPlayState().game.outcome);

  readonly ended = computed(() => this.outcome() !== "playing");

  /** Whether a level is in play with a move made, which Restart and starting another ask before losing. */
  readonly inProgress = computed(
    () => !this.ended() && this.inPlayState().moves.length > 0,
  );

  /** Whether a level comes after the level in play. */
  readonly hasNextLevel = computed(
    () => this.inPlayState().level.number < this.levels.length,
  );

  /** Whether the card over an ended level has been put away: never, as each card's buttons go on from it. */
  readonly resultClosed = signal(false).asReadonly();

  /** Active scene board state, input routing, timeline playback, and beat keeping. */
  private readonly session = new BoardSession({
    inPlay: () => this.inPlayState(),
    grid: () => this.grid(),
    feel: () => this.feel(),
    settings: () => this.settings(),
    beats: () => this.beatsState(),
    setBeats: (beats) => {
      this.beatsState.set(beats);
    },
    onRing: (square) => {
      this.ringState.set(square);
    },
    onHeld: (square) => {
      this.shownHeld.set(square);
    },
    canSwap: (boardSquare) => {
      const { game } = this.inPlayState();
      return (
        game.outcome === "playing" &&
        canSwap(game.board, boardSquare, this.rules.elements)
      );
    },
    goesOff: (boardSquare) => {
      const { board } = this.inPlayState().game;
      return goesOff(itemAt(board.pieces, boardSquare));
    },
    bunchMatesOf: (screenSquare) =>
      bunchMatesOf(this.inPlayState().game, screenSquare, this.rules.elements),
    carefulHint: () => this.carefulHint(),
    prepareMove: (move) => this.prepareMove(move),
    commitMove: (before, inPlay, card) => {
      this.commitMove(before, inPlay, card);
    },
    onCardShown: (card) => {
      this.sayCard(card);
    },
    onRested: (held, playMove) => {
      this.linePlayer.step(this.inPlayState(), held, playMove);
    },
  });

  /**
   * Takes the view's parts as a scene is made, and lays the level in play on
   * its board with them, at rest, every beat of a move it was playing on a
   * board before passed.
   */
  useView(kit: ViewKit): void {
    this.beatsState.set(this.beatsAtRest(this.inPlayState()));
    this.session.useView(kit);
  }

  /** Returns what the board plays: the play the scene draws, a new value as each starts. */
  play(): BoardPlay {
    return this.session.play();
  }

  /** Returns the picking the board's presses play on, made for the level in play. */
  picking(): Picking {
    return this.session.picking();
  }

  /** Returns the ring the keys move over the board, made for the level in play. */
  ring(): Ring {
    return this.session.ring();
  }

  /** Returns the hand's timeline while it shows a teaching level's own first move, or null. */
  hand(): Timeline | null {
    return this.session.hand();
  }

  /** Returns the shell's own sound cues on the scene's clock, the same list until one is added. */
  cues(): readonly SoundCue[] {
    return this.session.cues();
  }

  /**
   * Keeps the beats of the board's play by the scene's clock as a frame
   * starts: each goal's count as its flights land, the wind as the gust
   * that turns it sets in, the card at the level's end, and the board's
   * rest after a move, at which it plays the swap kept meanwhile; makes
   * the next move of the debug menu's line, if any, at rest; and shows the
   * hint once the board has rested long enough.
   */
  tick(nowMs: number, playedMs: number): void {
    this.session.tick(nowMs, playedMs);
  }

  /** Does what a press or a key on the board asks. */
  boardCommand(command: BoardCommand): void {
    this.session.boardCommand(command);
  }

  /** Moves the ring to a square, as the focus moving there does, once the board has a ring. */
  moveRing(square: Square): void {
    this.session.moveRing(square);
  }

  /** Taps a square, as a click assistive technology makes on its cell does, once the board has a ring. */
  tapSquare(square: Square): void {
    this.session.tapSquare(square);
  }

  /** Shows the hint at once, as Hint and H ask, putting down the fuzzball held first; never while a move plays. */
  hint(): void {
    this.session.hint();
  }

  /**
   * Lands the move in play at once, and puts down the fuzzball held, as
   * looking away does, since nothing in a level pauses.
   */
  pause(): void {
    this.session.pause();
  }

  /** Does nothing: no level pauses, so none goes on. */
  resume(): void {
    // Nothing pauses.
  }

  /**
   * Plays the level again on its deal, asking first once a move is made,
   * and resolves to whether it did.
   */
  async restart(): Promise<boolean> {
    if (!(await this.mayLoseRun(RESTART_QUESTION))) return false;
    const { level, deal } = this.inPlayState();
    // The same deal again stays off the record if it was played off it.
    this.begin(levelDealt(level, deal, this.rules), this.debug.offRecord());
    return true;
  }

  /**
   * Plays the level again on its next deal, as Try again and Play again do,
   * asking first once a move is made, and resolves to whether it did.
   */
  async newGame(): Promise<boolean> {
    if (!(await this.mayLoseRun(RESTART_QUESTION))) return false;
    this.begin(this.dealtAnew(this.inPlayState().level));
    return true;
  }

  /**
   * Plays a level, by its number, on its next deal, as coming back to it
   * does, asking first while one is in progress, and resolves to whether
   * it did.
   */
  async startLevel(level: number): Promise<boolean> {
    if (!(await this.mayLoseRun(levelQuestion(level)))) return false;
    this.begin(this.dealtAnew(levelAt(this.levels, level)));
    return true;
  }

  /** Takes up a level in play a saved game kept, at rest on the board after its last move, on the record unless `offRecord` says, without saying it. */
  takeUp(inPlay: LevelInPlay, offRecord = false): void {
    this.putInPlay(inPlay, offRecord);
  }

  /**
   * Puts a level in play a bug report kept on the board, at rest after its
   * last move, its card shown where the level had ended, asking first once
   * a move is made on the level in progress, and resolves to whether it
   * did. It is played off the record, the moves made on it from here on
   * included.
   */
  async load(inPlay: LevelInPlay): Promise<boolean> {
    if (!(await this.mayLoseRun(LOAD_QUESTION))) return false;
    this.putInPlay(inPlay, true);
    return true;
  }

  /**
   * Plays the level in play again on one of its deals, by its number from
   * 1, off the record, as the debug menu asks, asking first once a move is
   * made, and resolves to whether it did.
   */
  async playDeal(deal: number): Promise<boolean> {
    if (!(await this.mayLoseRun(dealQuestion(deal)))) return false;
    const { level } = this.inPlayState();
    const seed = itemAt(level.data.deals, deal - 1);
    this.begin(levelDealt(level, seed, this.rules), true);
    return true;
  }

  /**
   * Plays the level in play again on its deal, off the record, as the debug
   * menu's Play the certificate asks, asking first once a move is made, and
   * on it a line of moves, each in the screen's frame, one as the board
   * rests from the one before; and resolves to whether it did. The line
   * stops where the rules refuse a move of it, where the player takes over,
   * picking up a fuzzball or making a move, and where anything else changes
   * the level in play.
   */
  async playLine(moves: readonly Move[]): Promise<boolean> {
    if (!(await this.mayLoseRun(LINE_QUESTION))) return false;
    const { level, deal } = this.inPlayState();
    this.begin(levelDealt(level, deal, this.rules), true);
    this.linePlayer.start(moves, this.inPlayState());
    return true;
  }

  /**
   * Plays the level after the level in play on its next deal, as Next level
   * asks, where there is one, and resolves to whether it did.
   */
  async nextLevel(): Promise<boolean> {
    if (!this.hasNextLevel()) return false;
    return this.startLevel(this.inPlayState().level.number + 1);
  }

  /**
   * Plays one of the shell's own sounds at once, on the scene's clock, as a
   * card's button does: none before the board hands over the view's parts.
   */
  cue(sound: SoundName): void {
    this.session.cue(sound);
  }

  /** Plays the level after the one just cleared, on its next deal, where there is one. */
  protected override nextStage(): void {
    void this.nextLevel();
  }

  /** Returns a level in play on the deal a level begins on next. */
  private dealtAnew(level: LevelEntry): LevelInPlay {
    return levelDealt(level, this.records.nextDeal(level.data), this.rules);
  }

  /** Puts a level in play, at rest on the board, on the record unless `offRecord` says or the level is still locked, counts it begun, and says so. */
  private begin(inPlay: LevelInPlay, offRecord = false): void {
    this.putInPlay(inPlay, offRecord);
    this.announcer.say(describeLevelBegun(this.state()));
  }

  /**
   * Puts a level in play, at rest on the board, on the record unless
   * `offRecord` says or the level is still locked, and counts it begun;
   * the shell's cues still to play, as the button's that played it, play
   * on.
   */
  private putInPlay(inPlay: LevelInPlay, offRecord = false): void {
    const locked = !this.progress.isOpen(inPlay.level.number);
    this.debug.levelBegun(offRecord || locked);
    this.inPlayState.set(inPlay);
    this.beatsState.set(this.beatsAtRest(inPlay));
    this.session.resetForLevel();
    this.began();
  }

  /** Returns what the bar and the card show of a level in play at rest: its counts as the rules have them, and the card at its end, if it has ended, every star it earned lit. */
  private beatsAtRest(inPlay: LevelInPlay): Beats {
    const { goalsLeft, movesLeft } = inPlay.game;
    const { card } = this.endingOf(inPlay);
    return {
      goalsLeft,
      movesLow: movesLow(movesLeft, this.feel()),
      card,
      starsLit: card?.what === "cleared" ? card.stars : 0,
      wind: windOf(inPlay.level, inPlay.game),
    };
  }

  /** Plays a move through the rules, determines any ending, and announces the move before the board shows its timeline. */
  private prepareMove(move: Move): PreparedMove {
    const before = this.inPlayState();
    const { inPlay, record } = movePlayed(before, move, this.rules);
    const { cleared, card } = record.swap.refused
      ? PLAYS_ON
      : this.endingOf(inPlay);
    this.sayMove(record, before, inPlay, card);
    return { before, inPlay, record, cleared, card };
  }

  /** Commits an accepted move to records and reactive state once the board has taken its timeline. */
  private commitMove(
    before: LevelInPlay,
    inPlay: LevelInPlay,
    card: Card | null,
  ): void {
    if (!this.debug.offRecord()) this.keepRecords(before, inPlay, card);
    this.inPlayState.set(inPlay);
  }

  /** Keeps what a move made does to the records: its level's deal used, if it is the first, and the level cleared, if it clears it. */
  private keepRecords(
    before: LevelInPlay,
    after: LevelInPlay,
    card: Card | null,
  ): void {
    if (before.moves.length === 0) {
      this.records.dealUsed(before.level.data, before.deal);
    }
    if (card?.what === "cleared") this.keepCleared(after.level.data, card);
  }

  /** Keeps a level cleared, as the move that clears it is made: its stars and its moves to spare in its record, and the level after it opened. */
  private keepCleared(
    level: Level,
    { stars, spare }: Extract<Card, { what: "cleared" }>,
  ): void {
    this.records.cleared(level, stars, spare);
    this.progress.recordCleared(level.id);
  }

  /** Returns how a level in play ends: the encore and the stars of one a move cleared, and the card each end shows. */
  private endingOf({ level, game }: LevelInPlay): Ending {
    switch (game.outcome) {
      case "playing":
        return PLAYS_ON;
      case "over":
        return { cleared: null, card: { what: "over" } };
      case "cleared": {
        const stars = starsEarned(level.data, game.movesLeft);
        return {
          cleared: { encore: encore(game, this.rules.elements).record, stars },
          card: { what: "cleared", stars, spare: game.movesLeft },
        };
      }
    }
  }

  /**
   * Says a move as it is made, from the level in play before it to the one
   * it leaves and the card that ends the level, if any: the moves left
   * among it where it brings them low, as the sound at its rest does, and
   * the stars left to earn where it puts one out of reach, as the bar
   * shows.
   */
  private sayMove(
    record: MoveRecord,
    { game: before }: LevelInPlay,
    { level, game: after }: LevelInPlay,
    card: Card | null,
  ): void {
    const { movesLeft } = after;
    const low = lowMovesCue(
      before.movesLeft,
      { movesLeft, card },
      this.session.clockMs,
      this.feel(),
    );
    this.announcer.say(
      describeMove(
        record,
        goalsOf(before.goals, before.goalsLeft),
        goalsOf(after.goals, after.goalsLeft),
        {
          lowMoves: low === null ? null : movesLeft,
          starsToEarn: starsLeftAfter(level.data, before, after),
        },
      ),
    );
  }

  /** Says the card at the level's end, as it shows. */
  private sayCard(card: Card): void {
    const { level, game } = this.inPlayState();
    switch (card.what) {
      case "cleared":
        this.announcer.say(
          describeCleared(level.number, card.stars, card.spare),
        );
        return;
      case "over":
        this.announcer.say(describeOver(goalsOf(game.goals, game.goalsLeft)));
        return;
    }
  }

  /** Returns the careful player's move on the game in play, its squares on the screen, or null where it finds none. */
  private carefulHint(): Hint | null {
    const { game } = this.inPlayState();
    const move = carefulMove(game, this.rules.elements, this.rules.wind);
    if (move === null) return null;
    const { width } = this.grid();
    return { from: squareOf(move.from, width), to: squareOf(move.to, width) };
  }

  /** Returns the feel's numbers each play is built by: the design's, or as the debug menu tunes them. */
  private feel(): FeelTuning {
    return this.debug.tuning.tuning();
  }

  /** Returns how the player has set moves to play: their speed, and whether with Less motion. */
  private settings(): PlaySettings {
    return {
      speed: this.playerSettings.settings().speed,
      motion: this.playerSettings.lessMotion() ? "less" : "full",
    };
  }
}
