import { recordOf } from "@fz/core/records";
import type { SceneSurroundings } from "@fz/phaser/host";
import type { CssRect, Viewport } from "@fz/phaser/layout";
import {
  BakedAtlas,
  canvasChanged,
  onFirstFrame,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { type GameObjects, Scene } from "phaser";
import type { ShownGame } from "../rules/game/shown";
import type { PlayEvent } from "../rules/play/events";
import { type Frame, frameOf } from "../view/board/frame";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import type { ArtPalette } from "../view/colors/art_palette";
import type { BoardCommand } from "../view/input/commands";
import type { Moods } from "../view/life/moods";
import {
  type ClumpLook,
  type ClumpMemory,
  clumpLookAt,
  createClumpMemory,
  rememberClump,
} from "../view/timeline/clump_motion";
import { PINNED_FEEL } from "../view/timeline/feel";
import { type Moment, momentOf, sampleOfMoment } from "../view/timeline/moment";
import type { PlayMs } from "../view/timeline/play_ms";
import { BOARD_ATLAS } from "./atlas";
import { LAYERS, type Layer } from "./layers";
import { FuzzballsPainter } from "./painters/fuzzballs_painter";
import { TrayPainter } from "./painters/tray_painter";

/** The fuzzballs' moods while none has one of its own, so each is at peace. */
const AT_PEACE_ALL: Moods = new Map();

/** What the scene asks of the shell, and tells it. */
export interface FuzzDumpSceneOptions {
  /**
   * Moves the game on by the time a frame took, in milliseconds, handing
   * `hear` each event of the play since the last frame, once.
   */
  readonly tick: (deltaMs: number, hear: (event: PlayEvent) => void) => void;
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
  /** Returns whether the player welcomes motion. */
  readonly motion: () => boolean;
  /** Returns whether the player wants sound. */
  readonly sound: () => boolean;
  /** Takes where the board now lies on the canvas, in CSS pixels. */
  readonly onLayout: (board: CssRect) => void;
  /** Takes what a key, a swipe or a tap asks of the game. */
  readonly command: (command: BoardCommand) => void;
}

/**
 * Draws Fuzz Dump's board: moves the game on each frame, plays out each
 * rest and shake the play hears as its moment, and works out the frame the
 * board stands at, the clump in play moved by its own motions, its art
 * baked for the board's square in the shell's palette.
 *
 * Stand-in (S1): it draws the tray and the fuzzballs, none of the effects.
 */
export class FuzzDumpScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the tray: its ground and wall, lanes, rails, static, floor and rim. */
  tray!: TrayPainter;
  /** Draws every fuzzball. */
  fuzzballs!: FuzzballsPainter;
  /** Where the board lies on the canvas, as last laid out. */
  layout!: BoardLayout;
  /** The frame the board stands at, as the last update worked it out. */
  frame!: Frame;
  /** The moment the board plays, the game's latest rest's or shake's, or null before its first. */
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
   * layers, back to front, tells the shell where it lies, and says it is
   * ready once it has drawn.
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
    this.tray.paint(this.atlas.palette);
    this.place();
    this.frame = this.frameNow();
    this.lookAtClump();
    this.draw();
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Forgets the last game's past as a new one begins, moves the game on by
   * the time the frame took, lays the board out again on a new canvas or
   * under new chrome, bakes its art again for a new square or palette, and
   * draws the frame it stands at.
   */
  override update(_time: number, deltaMs: number): void {
    const run = this.options.run();
    if (run !== this.run) {
      this.run = run;
      this.moment = null;
      this.clumpMemory = createClumpMemory();
    }
    this.options.tick(deltaMs, this.hear);
    if (this.moved()) {
      this.measure();
      this.place();
    }
    if (this.atlas.bakeFor(this.options.palette(), this.artScale())) {
      this.tray.paint(this.atlas.palette);
    }
    this.frame = this.frameNow();
    this.lookAtClump();
    this.draw();
  }

  /** Draws the frame the board stands at. */
  private draw(): void {
    this.tray.draw(this.frame, this.layout);
    this.fuzzballs.draw(this.frame, this.clumpLook, this.layout.square);
  }

  /** Keeps the moment of a rest or a shake, and what the clump's own motions need of an event. */
  private readonly hear = (event: PlayEvent): void => {
    this.moment = momentOf(event, this.layout, PINNED_FEEL) ?? this.moment;
    rememberClump(this.clumpMemory, event, this.options.playMs(), PINNED_FEEL);
  };

  /**
   * Works out how the clump in play is drawn by its own motions now, never
   * breathing, since no game shown says whether its settle counts down.
   */
  private lookAtClump(): void {
    clumpLookAt(
      this.clumpMemory,
      false,
      this.options.playMs(),
      PINNED_FEEL,
      this.clumpLook,
    );
  }

  /** Returns the frame the board stands at, from the game and the moment under way, every fuzzball at peace. */
  private frameNow(): Frame {
    return frameOf({
      game: this.options.shown(),
      layout: this.layout,
      sample: sampleOfMoment(this.moment, this.options.playMs()),
      moods: AT_PEACE_ALL,
    });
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

/** Returns what builds a Fuzz Dump scene, for the canvas to show. */
export function makeFuzzDumpScene(
  options: FuzzDumpSceneOptions,
): (surroundings: SceneSurroundings) => FuzzDumpScene {
  return (surroundings) => new FuzzDumpScene(options, surroundings);
}
