// Active board session: owns the view-layer board state (picking, ring,
// hinting, current timeline play, hand, shell cues, owed gust, and scene
// clock) and drives per-frame beat updates and board commands.

import { type Square, indexOf, squareOf } from "../../rules/board/cells";
import { fromScreen } from "../../rules/board/orientation";
import type { Hint } from "../../rules/levels/level";
import type { Gust, MoveRecord } from "../../rules/move/record";
import type { LevelInPlay, Move } from "../../rules/run/saved_game";
import type { BoardPlay } from "../../scene/play_clock";
import type { BoardShape } from "../../view/board/spaces";
import type { SoundName } from "../../view/effects/sounds";
import type { Hinting } from "../../view/idle/hint";
import { lowMovesCue, movesLow } from "../../view/idle/low_moves";
import type { BoardCommand } from "../../view/input/commands";
import type { Ring } from "../../view/input/keys";
import type { GameInPlay, Picking } from "../../view/input/picking";
import type { Card, GridShown, WindShown } from "../../view/run_state";
import type {
  HeldChange,
  MoveStart,
  PlaySettings,
} from "../../view/timeline/build";
import type { FeelTuning } from "../../view/timeline/config/feel";
import type { Cleared } from "../../view/timeline/phases/level_end";
import { starsLitAt } from "../../view/timeline/stars_lit";
import type { SoundCue, Timeline } from "../../view/timeline/timeline";
import {
  type Beats,
  cardAt,
  goalsLeftAt,
  hasPassed,
  sameCounts,
  windAt,
} from "./beats";
import { goalsOf, windOf } from "./shown";
import type { ViewKit } from "./view_kit";

/** A tap that changes nothing held, as the board stands still. */
const NOTHING_HELD: HeldChange = { up: null, lookers: [], down: null };

/** Describes a move the board plays, and what the bar and the card keep to as it plays. */
interface MoveOnBoard {
  readonly record: MoveRecord;
  /** What each goal asked for as it started. */
  readonly goalsFrom: readonly number[];
  /** The moves left as it started, from which the moves running low are told. */
  readonly movesFrom: number;
  /** The card at the level's end it comes to, or null for a move after which the level plays on. */
  readonly card: Card | null;
  /** The wind as it started, which the bar shows until the gust that turns it sets in, or null for a level with none. */
  readonly windFrom: WindShown | null;
  /** The wind as it leaves it, or null for a level with none. */
  readonly windTo: WindShown | null;
}

/** Describes what the board shows: the play the scene draws, and the move it plays, or null for the board standing still, a tap or a hint. */
interface Showing {
  readonly play: BoardPlay;
  readonly move: MoveOnBoard | null;
}

/**
 * Describes the level on the board, as the view plays it: the view's parts
 * it is played with, the picking and the ring the player's presses and
 * keys play on, the hint's clock, what the board plays and whether its move
 * has rested, the hand, the shell's own sound cues and the gust's sweep
 * owed to the next move.
 */
interface LevelBoard {
  readonly kit: ViewKit;
  readonly picking: Picking;
  readonly ring: Ring;
  readonly hinting: Hinting;
  showing: Showing;
  /** Whether the move it shows, if any, has come to rest. */
  rested: boolean;
  /** The square of a fuzzball put down in the frame under way, which a move made in it starts by putting down, or null. */
  putDownNow: number | null;
  hand: Timeline | null;
  cues: readonly SoundCue[];
  /**
   * The gust whose sweep the next move that lets anything fall plays, as a
   * turn of the wind that let nothing fall leaves it, or null. A saved game
   * leaves it out on purpose, as a board laid anew does: a level taken up
   * sweeps no board for the turn its last move made.
   */
  gustOwed: Gust | null;
}

/** Describes the rules outcome of a move prepared for playback on the board. */
export interface PreparedMove {
  readonly before: LevelInPlay;
  readonly inPlay: LevelInPlay;
  readonly record: MoveRecord;
  readonly cleared: Cleared | null;
  readonly card: Card | null;
}

/** Describes the callbacks through which {@link BoardSession} reads run state and reports board-driven changes to the shell. */
export interface BoardHost {
  inPlay(): LevelInPlay;
  grid(): GridShown;
  feel(): FeelTuning;
  settings(): PlaySettings;
  beats(): Beats;
  setBeats(beats: Beats): void;
  /** Receives the square under the keyboard ring, in screen coordinates, or null. */
  onRing(square: Square | null): void;
  /** Receives the held fuzzball's index in screen coordinates, or null. */
  onHeld(square: number | null): void;
  /** Returns whether the piece at a rotated board-frame index can be swapped. */
  canSwap(boardSquare: number): boolean;
  /** Returns whether the piece at a rotated board-frame index goes off when tapped. */
  goesOff(boardSquare: number): boolean;
  /** Returns the screen-frame indices of fuzzballs that could bunch with `screenSquare`. */
  bunchMatesOf(screenSquare: number): readonly number[];
  /** Returns the careful hint move in screen coordinates, or null. */
  carefulHint(): Hint | null;
  /**
   * Evaluates a screen-frame move through the rules and announces it.
   * Must leave `inPlay()` unchanged until `commitMove()` so `show()` can land
   * the previous interrupted move's `goalsLeft`.
   */
  prepareMove(move: Move): PreparedMove;
  /** Commits an accepted move to records and reactive state after `show()`. */
  commitMove(before: LevelInPlay, inPlay: LevelInPlay, card: Card | null): void;
  /** Called once when a level-ending card beat passes on the active timeline. */
  onCardShown(card: Card): void;
  /** Called at each rested frame tick so the host can step any queued move line. */
  onRested(held: boolean, playMove: (move: Move) => LevelInPlay): void;
}

/** Returns the squares of a board as the picking and the ring take them, a gap no square of it. */
function shapeOf({ width, height, squares }: GridShown): BoardShape {
  return { width, height, open: squares.map((square) => square !== null) };
}

/**
 * Manages the active scene board's view state, scene clock, input commands,
 * timeline playback, beat progression, and hints on behalf of {@link BoardHost}.
 */
export class BoardSession {
  /** The level on the board, once the board has handed over the view's parts, or null before. */
  private board: LevelBoard | null = null;
  /** The square of the fuzzball the board currently shows held, or null. */
  private heldIndex: number | null = null;
  /** The scene's clock as it last ticked, in milliseconds. */
  private nowMs = 0;

  /** Answers the picking from the level in play, each square in the screen's frame. */
  private readonly answers: GameInPlay;

  constructor(private readonly host: BoardHost) {
    this.answers = {
      canSwap: (square) => this.host.canSwap(this.boardSquare(square)),
      goesOff: (square) => this.host.goesOff(this.boardSquare(square)),
      bunchMatesOf: (square) =>
        this.host
          .bunchMatesOf(this.screenSquare(square))
          .map((mate) => squareOf(mate, this.host.grid().width)),
      movePlays: () => this.movePlays(),
    };
  }

  /** Returns the scene's clock as it last ticked, in milliseconds. */
  get clockMs(): number {
    return this.nowMs;
  }

  /**
   * Takes the view's parts as a scene is made, resets the scene clock, and
   * lays the level in play on its board at rest.
   */
  useView(kit: ViewKit): void {
    // Each scene's clock starts from nothing.
    this.nowMs = 0;
    this.layOnBoard(kit, []);
  }

  /** Lays a newly begun or loaded level on the existing board, keeping shell cues still due to play. */
  resetForLevel(): void {
    const board = this.board;
    if (board === null) return;
    const toCome = board.cues.filter(({ atMs }) => atMs >= this.nowMs);
    this.layOnBoard(board.kit, toCome);
  }

  /** Returns what the board plays: the play the scene draws, a new value as each starts. */
  play(): BoardPlay {
    return this.levelBoard().showing.play;
  }

  /** Returns the picking the board's presses play on, made for the level in play. */
  picking(): Picking {
    return this.levelBoard().picking;
  }

  /** Returns the ring the keys move over the board, made for the level in play. */
  ring(): Ring {
    return this.levelBoard().ring;
  }

  /** Returns the hand's timeline while it shows a teaching level's own first move, or null. */
  hand(): Timeline | null {
    return this.levelBoard().hand;
  }

  /** Returns the shell's own sound cues on the scene's clock, the same list until one is added. */
  cues(): readonly SoundCue[] {
    return this.levelBoard().cues;
  }

  /**
   * Keeps the beats of the board's play by the scene's clock as a frame
   * starts, rests finished moves, notifies the host when at rest, and shows
   * the hint once the board has rested long enough.
   */
  tick(nowMs: number, playedMs: number): void {
    this.nowMs = nowMs;
    const board = this.levelBoard();
    board.putDownNow = null;
    const { play, move } = board.showing;
    if (move !== null) {
      this.keepBeats(play.timeline, move, playedMs);
      if (!board.rested && hasPassed(play.timeline.restMs, playedMs)) {
        this.rest(board, move);
      }
    }
    if (board.rested) {
      this.host.onRested(board.picking.held !== null, (next) => {
        this.playMove(board, next);
        return this.host.inPlay();
      });
    }
    if (
      !this.movePlays() &&
      this.host.inPlay().game.outcome === "playing" &&
      board.picking.held === null &&
      board.hinting.hintsAt(nowMs, false, this.host.feel())
    ) {
      this.showHint(board);
    }
  }

  /** Does what a press or a key on the board asks. */
  boardCommand(command: BoardCommand): void {
    const board = this.levelBoard();
    switch (command.what) {
      case "pick-up":
        this.pickUp(board, command.square, command.mates);
        return;
      case "put-down":
        this.putDown(board, command.square);
        return;
      case "swap":
        this.playMove(board, {
          from: this.screenSquare(command.from),
          to: this.screenSquare(command.to),
        });
        return;
      case "set-off": {
        const square = this.screenSquare(command.square);
        this.playMove(board, { from: square, to: square });
        return;
      }
      case "hint":
        this.hint();
        return;
      case "move-ring":
        this.host.onRing(command.square);
        return;
    }
  }

  /** Moves the ring to a square, as the focus moving there does, once the board has a ring. */
  moveRing(square: Square): void {
    for (const command of this.board?.ring.moveTo(square) ?? []) {
      this.boardCommand(command);
    }
  }

  /** Taps a square, as a click assistive technology makes on its cell does, once the board has a ring. */
  tapSquare(square: Square): void {
    for (const command of this.board?.ring.tapAt(square) ?? []) {
      this.boardCommand(command);
    }
  }

  /** Shows the hint at once, as Hint and H ask, putting down the fuzzball held first; never while a move plays. */
  hint(): void {
    const board = this.board;
    if (
      board === null ||
      this.host.inPlay().game.outcome !== "playing" ||
      this.movePlays()
    ) {
      return;
    }
    // Asked for, the hint shows whenever the board rests; this starts the
    // wait for the next from now.
    board.hinting.hintsAt(this.nowMs, true, this.host.feel());
    for (const command of board.picking.putDown()) this.boardCommand(command);
    this.showHint(board);
  }

  /** Lands the move in play at once and puts down the fuzzball held, as looking away does. */
  pause(): void {
    const board = this.board;
    if (board === null) return;
    for (const command of board.picking.letGo()) this.boardCommand(command);
    const { play, move } = board.showing;
    board.showing = { play: { ...play, landed: true }, move };
  }

  /** Plays one of the shell's own sounds at once on the scene's clock; none before `useView()`. */
  cue(sound: SoundName): void {
    const board = this.board;
    if (board === null) return;
    const cue = { atMs: this.nowMs, sound, cents: 0, volume: 1 };
    board.cues = [...board.cues, cue];
  }

  /**
   * Lays the level in play on the board, at rest, with the view's parts,
   * and the picking, the ring and the hint's clock made for it, and the
   * shell's cues given; the hint's clock starts now.
   */
  private layOnBoard(kit: ViewKit, cues: readonly SoundCue[]): void {
    const grid = this.host.grid();
    const shape = shapeOf(grid);
    const { level, moves } = this.host.inPlay();
    const picking = new kit.Picking(shape, this.answers);
    const hinting = new kit.Hinting(
      moves.length === 0 ? level.data.hint : null,
    );
    hinting.rests(this.nowMs);
    const ring = new kit.Ring(shape, picking);
    this.host.onRing(ring.square);
    this.setHeld(null);
    this.board = {
      kit,
      picking,
      ring,
      hinting,
      showing: {
        play: this.boardPlay(
          kit,
          grid,
          kit.heldTimelineOf(
            grid,
            NOTHING_HELD,
            this.host.feel(),
            this.host.settings(),
          ),
        ),
        move: null,
      },
      rested: true,
      putDownNow: null,
      hand: null,
      cues,
      gustOwed: null,
    };
  }

  /** Picks up the fuzzball on a square, as the board shows it while no move plays; while one does, it shows as the board rests. */
  private pickUp(
    board: LevelBoard,
    square: Square,
    mates: readonly Square[],
  ): void {
    if (this.movePlays()) return;
    const up = this.screenSquare(square);
    this.showTap(board, {
      up,
      lookers: mates.map((mate) => this.screenSquare(mate)),
      down: board.putDownNow,
    });
    this.setHeld(up);
  }

  /** Puts down the fuzzball the board shows held. */
  private putDown(board: LevelBoard, square: Square): void {
    const down = this.screenSquare(square);
    if (this.heldIndex !== down) return;
    this.showTap(board, { ...NOTHING_HELD, down });
    this.setHeld(null);
    board.putDownNow = down;
  }

  /** Updates the held square index and notifies the host. */
  private setHeld(square: number | null): void {
    this.heldIndex = square;
    this.host.onHeld(square);
  }

  /** Hands the board a tap between moves to play. */
  private showTap(board: LevelBoard, change: HeldChange): void {
    const grid = this.host.grid();
    const { kit } = board;
    this.show(board, {
      play: this.boardPlay(
        kit,
        grid,
        kit.heldTimelineOf(
          grid,
          change,
          this.host.feel(),
          this.host.settings(),
        ),
      ),
      move: null,
    });
  }

  /**
   * Hands the board a play, the counts of a move it puts away landed at
   * once: a copy still flying to its goal flies on, but its count shows
   * already.
   */
  private show(board: LevelBoard, showing: Showing): void {
    if (board.showing.move !== null) {
      const { goalsLeft } = this.host.inPlay().game;
      this.host.setBeats({ ...this.host.beats(), goalsLeft });
    }
    board.showing = showing;
  }

  /** Plays a move through the host, hands its timeline to the board, and commits accepted moves. */
  private playMove(board: LevelBoard, move: Move): void {
    const grid = this.host.grid();
    const { before, inPlay, record, cleared, card } =
      this.host.prepareMove(move);
    const start: MoveStart = {
      grid,
      wind: windOf(before.level, before.game),
      goals: goalsOf(before.game.goals, before.game.goalsLeft),
      held: board.putDownNow,
      gustOwed: board.gustOwed,
    };
    const timeline = board.kit.timelineOf(
      record,
      start,
      this.host.feel(),
      this.host.settings(),
      cleared,
    );
    this.show(board, {
      play: this.boardPlay(board.kit, grid, timeline),
      move: {
        record,
        goalsFrom: before.game.goalsLeft,
        movesFrom: before.game.movesLeft,
        card,
        windFrom: this.host.beats().wind,
        windTo: windOf(inPlay.level, inPlay.game),
      },
    });
    board.rested = false;
    this.setHeld(null);
    board.putDownNow = null;
    board.gustOwed = board.kit.gustOwedAfter(record, board.gustOwed);
    if (record.swap.refused) return;
    this.host.commitMove(before, inPlay, card);
    board.hinting.moves();
    board.hand = null;
  }

  /** Keeps the bar's counts and its wind, the card and its stars lit to where a move on the board stands on its timeline, saying the card as it shows. */
  private keepBeats(
    timeline: Timeline,
    move: MoveOnBoard,
    playedMs: number,
  ): void {
    const beats = this.host.beats();
    const goalsLeft = goalsLeftAt(timeline.counts, move.goalsFrom, playedMs);
    const card = cardAt(timeline, move.card, playedMs);
    const starsLit =
      timeline.end === null ? 0 : starsLitAt(timeline.end, playedMs);
    const wind = windAt(timeline, move.windFrom, move.windTo, playedMs);
    if (
      sameCounts(goalsLeft, beats.goalsLeft) &&
      card === beats.card &&
      starsLit === beats.starsLit &&
      wind === beats.wind
    ) {
      return;
    }
    this.host.setBeats({ ...beats, goalsLeft, card, starsLit, wind });
    if (card !== null && beats.card === null) this.host.onCardShown(card);
  }

  /**
   * Takes the board coming to rest after a move: unless the swap was
   * refused, the moves left show low from here, with their sound where the
   * move brought them there, and the hint's clock starts again; then the
   * swap kept while it played plays, or else a fuzzball picked up meanwhile
   * shows held.
   */
  private rest(board: LevelBoard, move: MoveOnBoard): void {
    board.rested = true;
    if (!move.record.swap.refused) {
      const { movesLeft } = this.host.inPlay().game;
      const after = { movesLeft, card: move.card };
      const low = lowMovesCue(
        move.movesFrom,
        after,
        this.nowMs,
        this.host.feel(),
      );
      if (low !== null) board.cues = [...board.cues, low];
      this.host.setBeats({
        ...this.host.beats(),
        movesLow: movesLow(movesLeft, this.host.feel()),
      });
      board.hinting.rests(this.nowMs);
    }
    this.playKept(board);
  }

  /** Plays the swap kept while the move on the board played, or shows a fuzzball picked up meanwhile held. */
  private playKept(board: LevelBoard): void {
    const kept = board.picking.boardRests();
    if (kept.length > 0) {
      for (const command of kept) this.boardCommand(command);
      return;
    }
    const held = board.picking.held;
    if (held === null) return;
    this.pickUp(board, held, this.answers.bunchMatesOf(held));
  }

  /**
   * Shows the hint on the board: the careful player's move, or a teaching
   * level's own first move with the hand, the two fuzzballs hopping.
   */
  private showHint(board: LevelBoard): void {
    const shown = board.hinting.shown(() => this.host.carefulHint());
    if (shown === null) return;
    const { kit } = board;
    const grid = this.host.grid();
    this.show(board, {
      play: this.boardPlay(
        kit,
        grid,
        kit.hintTimeline(grid, shown.move, this.host.feel()),
      ),
      move: null,
    });
    if (shown.hand) {
      board.hand = kit.handTimeline(
        shown.move,
        this.host.feel(),
        this.host.settings().motion,
      );
    }
  }

  /** Returns a play of a timeline from the board as it starts, at the player's speed. */
  private boardPlay(
    kit: ViewKit,
    grid: GridShown,
    timeline: Timeline,
  ): BoardPlay {
    return {
      grid,
      timeline,
      feel: kit.pacedFeel(this.host.feel(), this.host.settings().speed),
      landed: false,
    };
  }

  /** Returns whether a move plays on the board, which keeps a swap made meanwhile for when it rests. */
  private movePlays(): boolean {
    return this.board !== null && !this.board.rested;
  }

  /** Returns a square of the screen by its index on the board as the screen shows it. */
  private screenSquare(square: Square): number {
    return indexOf(square, this.host.grid().width);
  }

  /** Returns the square of the game in play's board, in its own frame, that a square of the screen shows. */
  private boardSquare(square: Square): number {
    return fromScreen(this.host.inPlay().game, this.screenSquare(square));
  }

  /** Returns the level on the board, which the scene asks for only once the board has handed over the view's parts. */
  private levelBoard(): LevelBoard {
    if (this.board === null) {
      throw new Error("The board asked for the level before its view's parts.");
    }
    return this.board;
  }
}
