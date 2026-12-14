import { recordOf } from "@fz/core/records";
import type { SceneSurroundings } from "@fz/phaser/host";
import type { CssRect, Viewport } from "@fz/phaser/layout";
import {
  BakedAtlas,
  CAMERA_SCROLL,
  CameraShake,
  canvasChanged,
  onFirstFrame,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { type GameObjects, Scene } from "phaser";
import type { ShownGame } from "../rules/game/shown";
import type { PlayEvent } from "../rules/play/events";
import type { Step } from "../rules/play/steps";
import type { Tray } from "../rules/tray/tray";
import { type Frame, FrameBook } from "../view/board/frame";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import type { ArtPalette } from "../view/colors/art_palette";
import type { BoardCommand } from "../view/input/commands";
import type { HeldWays } from "../view/input/held_ways";
import type { TouchFeel, TouchWay } from "../view/input/touch";
import {
  type LifeFeel,
  PINNED_LIFE_FEEL,
  lifeFor,
} from "../view/life/life_feel";
import {
  type LifeMemory,
  MoodBook,
  createMemory,
  remember,
} from "../view/life/moods";
import type { SoundName } from "../view/sounds/sounds";
import {
  type ClumpLook,
  type ClumpMemory,
  clumpLookAt,
  createClumpMemory,
  rememberClump,
} from "../view/timeline/clump_motion";
import { type Feel, PINNED_FEEL, feelFor } from "../view/timeline/feel";
import { type Moment, momentOf, sampleOfMoment } from "../view/timeline/moment";
import { type PlayMs, playMsAtStep } from "../view/timeline/play_ms";
import { AT_REST, type TimelineSample } from "../view/timeline/sample";
import type { Timeline } from "../view/timeline/timeline";
import { BOARD_ATLAS } from "./atlas";
import { playByKeys } from "./board_keys";
import { playByPointer } from "./board_pointer";
import { BoardSounds } from "./board_sounds";
import { LAYERS, type Layer } from "./layers";
import { FuzzballsPainter } from "./painters/fuzzballs_painter";
import { StaticPainter } from "./painters/static_painter";
import { TrayPainter } from "./painters/tray_painter";
import { TuftPainter } from "./painters/tuft_painter";

/** Describes the event a moment plays, and the tray as the moment heard it, from which it is built again in a new feel. */
interface MomentHeard {
  readonly event: PlayEvent;
  readonly tray: Tray;
}

/** What the scene asks of the shell, and tells it. */
export interface FuzzDumpSceneOptions {
  /**
   * Moves the game on by the time a frame took, in milliseconds, handing
   * `hear` each event of the play since the last frame, once, with the step
   * it came at.
   */
  readonly tick: (
    deltaMs: number,
    hear: (event: PlayEvent, at: Step) => void,
  ) => void;
  /**
   * Returns how many games have begun since the page loaded, each new game
   * or game taken up adding one; at a new number the scene forgets the last
   * game's past.
   */
  readonly run: () => number;
  /** Returns the game to draw, as the rules show it now. */
  readonly shown: () => ShownGame;
  /** Returns how long the game has played, which pause stops, and by which its moments play out. */
  readonly playMs: () => PlayMs;
  /** Returns the colors to draw in, from the page's roles; a new value bakes the board's art again. */
  readonly palette: () => ArtPalette;
  /** Returns whether the player welcomes motion; without it, the board plays in Less motion's feel. */
  readonly motion: () => boolean;
  /**
   * Returns the view's feel before Less motion, the debug menu's tuned copy
   * or the pinned one; a new value plays at once.
   */
  readonly feel: () => Feel;
  /**
   * Returns the numbers of the fuzzballs' life before Less motion, the debug
   * menu's tuned copy or the pinned one; a new value plays at once.
   */
  readonly life: () => LifeFeel;
  /** Returns whether the player wants sound, which the scene mutes the game's sound by. */
  readonly sound: () => boolean;
  /** Returns the shell's own sounds asked for since the last call, in order, which the scene takes and plays each frame so none piles up. */
  readonly sounds: () => readonly SoundName[];
  /** Takes where the board now lies on the canvas, in CSS pixels. */
  readonly onLayout: (board: CssRect) => void;
  /** Returns the way a finger plays the board, as the settings have it: a swipe, a tap on a column, or none, where the shell's buttons play it. */
  readonly touchWay: () => TouchWay;
  /** Returns whether a flick down drops the clump, as the settings have it. */
  readonly flickToDrop: () => boolean;
  /** Returns the numbers a finger is read by, the debug menu's tuned copy or the pinned one; a new value is read by from the next press. */
  readonly touch: () => TouchFeel;
  /** Takes what a key, a swipe or a tap asks of the game. */
  readonly command: (command: BoardCommand) => void;
  /** The ways the clump is held going, which the board's keys share with the shell's buttons, so a key and a button held together hold as two keys would. */
  readonly held: HeldWays;
}

/**
 * Draws Fuzz Dump's board, and plays it by its keys and by a finger or
 * the mouse, in the way the settings say a finger plays it: moves the
 * game on each frame, plays out each rest and shake the play hears as its
 * moment, and a game's end no rest plays as the end's own, in the feel the
 * shell hands it, as the player set motion, the moment under way played
 * in a new one at once, and draws the frame the board stands at, shaken
 * as it has it, each fuzzball in the mood the life gives it, the clump in
 * play moved by its own motions, its art baked for the board's square in
 * the shell's palette.
 *
 * It plays the sound of each event the play hands on, of each cue of the
 * moment as the frame passes it, and the shell's own, while the player
 * wants sound.
 *
 * Stand-in (S1): it draws the tray, the fuzzballs, the tufts and static,
 * but neither a score line nor a chain's mark.
 */
export class FuzzDumpScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the tray: its ground and wall, lanes, rails, static, floor and rim. */
  tray!: TrayPainter;
  /** Draws every fuzzball. */
  fuzzballs!: FuzzballsPainter;
  /** Draws the tufts of fluff the fuzzballs throw. */
  tufts!: TuftPainter;
  /** Draws static: each bolt along a row as it clears, and the sparks at their heads and over full rails. */
  staticPainter!: StaticPainter;
  /** Plays the board's sounds. */
  sounds!: BoardSounds;
  /** Where the board lies on the canvas, as last laid out. */
  layout!: BoardLayout;
  /** The frame the board stands at, as the last update worked it out, written over in place. */
  frame!: Frame;
  /** Holds the frame, written over in place, so a frame at rest makes nothing. */
  private readonly frameBook = new FrameBook();
  /** The moment the board plays, the game's latest rest's or shake's, or its end's, or null before its first and once it is over. */
  moment: Moment | null = null;
  /** How the clump in play is drawn off its squares and scaled by its own motions, as the last update worked it out. */
  readonly clumpLook: ClumpLook = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

  /** The canvas as the board was last laid out on it. */
  private viewport!: Viewport;
  /** Bakes the board's art, in the shell's palette and for the board's square. */
  private atlas!: BakedAtlas<ArtPalette>;
  /** The number of the game on the board, as `run()` gave it. */
  private run!: number;
  /** What the clump's own motions keep of the events of the game on the board. */
  private clumpMemory: ClumpMemory = createClumpMemory();
  /** What the fuzzballs' life keeps of the events of the game on the board. */
  private lifeMemory: LifeMemory = createMemory();
  /** The view's feel as the shell last handed it and the player last set motion, and those two. */
  private feel: Feel = PINNED_FEEL;
  private tunedFeel: Feel = PINNED_FEEL;
  private welcomesMotion = true;
  /** The life's numbers as the shell last handed them and the player last set motion, and the shell's. */
  private life: LifeFeel = PINNED_LIFE_FEEL;
  private tunedLife: LifeFeel = PINNED_LIFE_FEEL;
  /**
   * Each fuzzball's mood as the last update worked it out, written over in
   * place, how many times one has come out otherwise, and what they were
   * worked out from: the game shown and the time of play, and whether an
   * event, a feel or a life came since.
   */
  private moodBook = new MoodBook();
  private moodsWritten = 0;
  private moodedGame: ShownGame | null = null;
  private moodedAt: PlayMs | null = null;
  private moodsStale = true;
  /** What the moment the board plays was built from, or null while it plays none. */
  private momentHeard: MomentHeard | null = null;
  /** What the frame was last worked out from: the game shown, the layout, the moment as it stood and the moods, by how many of their writes had changed them. */
  private framedGame: ShownGame | null = null;
  private framedLayout: BoardLayout | null = null;
  private framedSample: TimelineSample | null = null;
  private framedMoodsWritten = -1;
  /** Shakes the board by the frame's shift. */
  private shake!: CameraShake;

  constructor(
    private readonly options: FuzzDumpSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("fuzz-dump-scene");
    super(key);
    this.key = key;
  }

  /**
   * Lays the board out, bakes its art for it, makes what draws it in its
   * layers, back to front, tells the shell where it lies, starts loading
   * the sounds, hears the keys and the pointer, and says it is ready once
   * it has drawn.
   */
  create(): void {
    this.run = this.options.run();
    this.measure();
    this.atlas = new BakedAtlas(
      this,
      BOARD_ATLAS,
      this.options.palette(),
      this.artScale(),
    );
    const layers = this.layers();
    this.tray = new TrayPainter(this, layers.tray);
    this.fuzzballs = new FuzzballsPainter(this, layers.fuzzballs);
    this.tufts = new TuftPainter(this, layers.fluff);
    this.staticPainter = new StaticPainter(
      this,
      layers.static,
      this.atlas.scale,
    );
    this.shake = new CameraShake(this.cameras.main, CAMERA_SCROLL);
    this.sounds = new BoardSounds(this);
    this.feelNow();
    this.tray.paint(this.atlas.palette);
    this.place();
    this.frameNow();
    this.lookAtClump();
    this.draw();
    playByKeys(this, this.options.held, this.options.command);
    playByPointer(this, {
      touchWay: this.options.touchWay,
      flickToDrop: this.options.flickToDrop,
      touch: this.options.touch,
      layout: () => this.layout,
      command: this.options.command,
    });
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Forgets the last game's past as a new one begins, takes the feel and
   * the life anew as the shell hands others or the player sets motion
   * otherwise, moves the game on by the time the frame took, hears the
   * shell's own sounds, the tick's among them, and the moment's cues up to
   * now, lays the board out again on a new canvas or under new chrome,
   * bakes its art again for a new square or palette, draws the frame it
   * stands at, each fuzzball in its mood, and plays the frame's sounds.
   */
  override update(_time: number, deltaMs: number): void {
    const run = this.options.run();
    if (run !== this.run) {
      this.run = run;
      this.moment = null;
      this.momentHeard = null;
      this.clumpMemory = createClumpMemory();
      this.lifeMemory = createMemory();
      this.moodBook = new MoodBook();
      this.moodsStale = true;
    }
    this.feelNow();
    this.options.tick(deltaMs, this.hear);
    this.sounds.hearShell(this.options.sounds());
    this.sounds.hearMoment(this.moment, this.options.playMs());
    const moved = this.moved();
    if (moved) {
      this.measure();
      this.place();
    }
    this.bakeNow(moved);
    this.frameNow();
    this.lookAtClump();
    this.draw();
    this.sounds.play(this.options.sound());
  }

  /** Draws the frame the board stands at, shaken by its shift. */
  private draw(): void {
    this.tray.draw(this.frame, this.layout);
    this.fuzzballs.draw(this.frame, this.clumpLook, this.layout.square);
    this.tufts.draw(this.frame.effects);
    this.staticPainter.draw(this.frame.effects);
    this.shake.shake(this.frame.shift);
  }

  /**
   * Plays a rest, a shake, or a game's end no rest plays, as its moment,
   * on the tray as it found it; keeps what the clump's own motions and the
   * life need of an event, as of the time of play its step came at, so
   * they play alike at any frame rate; and hears its sound.
   */
  private readonly hear = (event: PlayEvent, at: Step): void => {
    const { tray } = this.options.shown();
    const moment = momentOf(event, this.layout, this.feel, tray);
    if (moment !== null) {
      this.moment = moment;
      this.momentHeard = { event, tray };
    }
    const now = playMsAtStep(at);
    rememberClump(this.clumpMemory, event, now, this.feel);
    remember(this.lifeMemory, event, now);
    this.moodsStale = true;
    this.sounds.hearEvent(event);
  };

  /**
   * Takes the view's feel and the life's anew where the shell hands others
   * or the player set motion otherwise, and plays the moment under way and
   * the fuzzballs' moods in them at once.
   */
  private feelNow(): void {
    const tuned = this.options.feel();
    const tunedLife = this.options.life();
    const welcomesMotion = this.options.motion();
    if (
      tuned === this.tunedFeel &&
      tunedLife === this.tunedLife &&
      welcomesMotion === this.welcomesMotion
    ) {
      return;
    }
    this.tunedFeel = tuned;
    this.tunedLife = tunedLife;
    this.welcomesMotion = welcomesMotion;
    this.feel = feelFor(tuned, welcomesMotion);
    this.life = lifeFor(tunedLife, welcomesMotion);
    this.moodsStale = true;
    this.replayMoment();
  }

  /**
   * Builds the moment under way again in the feel now, from the same start,
   * so Less motion stills a shake as it is turned on, its cues already
   * heard not heard again.
   */
  private replayMoment(): void {
    const heard = this.momentHeard;
    if (this.moment === null || heard === null) return;
    const moment = momentOf(heard.event, this.layout, this.feel, heard.tray);
    if (moment === null) return;
    this.moment = moment;
    this.sounds.retake(moment);
  }

  /**
   * Works out how the clump in play is drawn by its own motions now,
   * breathing while the game shown has its settle counting down.
   */
  private lookAtClump(): void {
    clumpLookAt(
      this.clumpMemory,
      this.options.shown().settling,
      this.options.playMs(),
      this.feel,
      this.clumpLook,
    );
  }

  /**
   * Works out the frame the board stands at, from the game, the moment
   * under way and each fuzzball's mood, only where the game, the layout,
   * the moment or a mood moved since the last.
   */
  private frameNow(): void {
    const game = this.options.shown();
    const sample = this.playMoment();
    this.moodsNow(game);
    if (
      game === this.framedGame &&
      this.layout === this.framedLayout &&
      sample === this.framedSample &&
      this.moodsWritten === this.framedMoodsWritten
    ) {
      return;
    }
    this.framedGame = game;
    this.framedLayout = this.layout;
    this.framedSample = sample;
    this.framedMoodsWritten = this.moodsWritten;
    const { moods } = this.moodBook;
    this.frame = this.frameBook.write(game, this.layout, sample, moods);
  }

  /**
   * Works out each fuzzball's mood in a game now, only where the game, the
   * time of play, an event, the feel or the life moved since the last,
   * written over in place, and counts a write where one came out otherwise,
   * so the frame is worked out again only then.
   */
  private moodsNow(game: ShownGame): void {
    const now = this.options.playMs();
    if (game === this.moodedGame && now === this.moodedAt && !this.moodsStale) {
      return;
    }
    this.moodedGame = game;
    this.moodedAt = now;
    this.moodsStale = false;
    const { lifeMemory, feel, life } = this;
    if (this.moodBook.write(game, lifeMemory, now, feel, life)) {
      this.moodsWritten += 1;
    }
  }

  /**
   * Plays the moment under way on to now, and lets it go once it is over,
   * a game's end once the pile has nodded off, so the board at rest is
   * worked out no more; returns how it stands, or the board at rest.
   */
  private playMoment(): TimelineSample {
    const { moment } = this;
    if (moment === null) return AT_REST;
    const now = this.options.playMs();
    const sample = sampleOfMoment(moment, now);
    if (!isOver(moment, sample, now)) return sample;
    this.moment = null;
    this.momentHeard = null;
    return AT_REST;
  }

  /**
   * Bakes the board's art again where it was laid out anew or the shell
   * hands another palette, and paints what draws in the new bake's colors
   * and scale. The atlas isn't asked otherwise, since asking makes a record
   * of the scale.
   */
  private bakeNow(laidOut: boolean): void {
    const palette = this.options.palette();
    if (!laidOut && palette === this.atlas.palette) return;
    if (this.atlas.bakeFor(palette, this.artScale())) {
      this.tray.paint(this.atlas.palette);
      this.staticPainter.paint(this.atlas.scale);
    }
  }

  /** Returns the scale the board's art is drawn at: a square's side, at the canvas's pixel ratio. */
  private artScale(): ArtScale {
    return { unit: this.layout.square, pixelRatio: this.layout.pixelRatio };
  }

  /** Returns whether the canvas, its pixel ratio or the chrome over it changed. */
  private moved(): boolean {
    return (
      canvasChanged(this, this.viewport) ||
      this.viewport.insets !== this.surroundings.insets()
    );
  }

  /** Returns a layer for each entry of the list, made back to front. */
  private layers(): Readonly<Record<Layer, GameObjects.Layer>> {
    return recordOf(LAYERS, () => this.add.layer());
  }

  /** Works out where the board lies on the canvas as it now is. */
  private measure(): void {
    this.viewport = viewportOf(this, this.surroundings.insets());
    this.layout = layoutOf(this.viewport);
  }

  /** Puts the board where it was last laid out, and tells the shell where. */
  private place(): void {
    this.tray.layout(this.layout);
    this.options.onLayout(this.layout.css);
  }
}

/**
 * Returns whether a moment is over at a time of play, as it stands then:
 * past its end, with no effect of it still under way, and no fuzzball it
 * moves, as a landing that springs back past the end is, but those it
 * holds for good, as a game's end holds the pile asleep, which their moods
 * hold from then.
 */
function isOver(moment: Moment, sample: TimelineSample, now: PlayMs): boolean {
  return (
    now >= moment.startMs + moment.timeline.endMs &&
    sample.effects.length === 0 &&
    onlyHeld(sample, moment.timeline)
  );
}

/** Returns whether each fuzzball a moment's sample still moves is one its timeline holds for good, as true for none. */
function onlyHeld({ tracks }: TimelineSample, timeline: Timeline): boolean {
  for (const id of tracks.keys()) {
    if (timeline.tracks.get(id)?.doneMs !== null) return false;
  }
  return true;
}

/** Returns what builds a Fuzz Dump scene, for the canvas to show. */
export function makeFuzzDumpScene(
  options: FuzzDumpSceneOptions,
): (surroundings: SceneSurroundings) => FuzzDumpScene {
  return (surroundings) => new FuzzDumpScene(options, surroundings);
}
