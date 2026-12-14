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
import { Scene } from "phaser";
import type { ShownGame } from "../rules/game/shown";
import type { PlayEvent } from "../rules/play/events";
import { type Frame, frameOf } from "../view/board/frame";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import type { ArtPalette } from "../view/colors/art_palette";
import type { BoardCommand } from "../view/input/commands";
import { createMemory, moodsOf, remember } from "../view/life/moods";
import { PINNED_FEEL } from "../view/timeline/feel";
import { type Moment, momentOf, sampleOfMoment } from "../view/timeline/moment";
import type { PlayMs } from "../view/timeline/play_ms";
import { BOARD_ATLAS } from "./atlas";
import { TrayPainter } from "./tray_painter";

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
 * board stands at, its art baked for the board's square in the shell's
 * palette.
 *
 * Stand-in (S1): it draws the empty tray alone, none of the frame, laid out
 * again as the canvas or the chrome over it changes, and painted again in
 * a new palette.
 */
export class FuzzDumpScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the tray and its wall. */
  tray!: TrayPainter;
  /** The frame the board stands at, as the last update worked it out. */
  frame!: Frame;
  /** The moment the board plays, the game's latest rest's or shake's, or null before its first. */
  moment: Moment | null = null;

  /** The canvas as the board was last laid out on it. */
  private viewport!: Viewport;
  /** Where the board lies on the canvas, as last laid out. */
  private layout!: BoardLayout;
  /** Bakes the board's art, in the shell's palette and for the board's square. */
  private atlas!: BakedAtlas<ArtPalette>;
  /** What the fuzzballs' life keeps of the game's past. */
  private memory = createMemory();
  /** The number of the game on the board, as `run()` gave it. */
  private run!: number;

  constructor(
    private readonly options: FuzzDumpSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("fuzz-dump-scene");
    super(key);
    this.key = key;
  }

  /** Lays the board out, bakes its art for it, and builds what draws it. */
  create(): void {
    this.run = this.options.run();
    this.tray = new TrayPainter(this, this.add.layer());
    this.layOut();
    this.atlas = new BakedAtlas(
      this,
      BOARD_ATLAS,
      this.options.palette(),
      this.artScale(),
    );
    this.tray.paint(this.atlas.palette);
    this.frame = this.frameNow();
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Forgets the last game's past as a new one begins, moves the game on by
   * the time the frame took, lays the board out again on a new canvas or
   * under new chrome, bakes its art again for a new square or palette, and
   * works out the frame it stands at.
   */
  override update(_time: number, deltaMs: number): void {
    const run = this.options.run();
    if (run !== this.run) {
      this.run = run;
      this.memory = createMemory();
      this.moment = null;
    }
    this.options.tick(deltaMs, this.hear);
    if (this.moved()) this.layOut();
    if (this.atlas.bakeFor(this.options.palette(), this.artScale())) {
      this.tray.paint(this.atlas.palette);
    }
    this.frame = this.frameNow();
  }

  /** Keeps what the life needs of an event, and the moment of a rest or a shake. */
  private readonly hear = (event: PlayEvent): void => {
    remember(this.memory, event);
    this.moment = momentOf(event, this.layout, PINNED_FEEL) ?? this.moment;
  };

  /** Returns the frame the board stands at, from the game, the moment under way and the fuzzballs' moods. */
  private frameNow(): Frame {
    const game = this.options.shown();
    const now = this.options.playMs();
    return frameOf({
      game,
      layout: this.layout,
      sample: sampleOfMoment(this.moment, now),
      moods: moodsOf(game, this.memory, now, PINNED_FEEL),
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

  /** Works out where the board lies, puts it there, and tells the shell where. */
  private layOut(): void {
    this.viewport = viewportOf(this, this.surroundings.insets());
    this.layout = layoutOf(this.viewport);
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
