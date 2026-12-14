import type { SceneSurroundings } from "@fz/phaser/host";
import type { CssRect, Viewport } from "@fz/phaser/layout";
import {
  canvasChanged,
  onFirstFrame,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import { Scene } from "phaser";
import { boardMetrics } from "../view/board/board_metrics";
import type { TrayPalette } from "../view/colors/palette";
import { TrayPainter } from "./tray_painter";

/** What the scene asks of the shell, and tells it. */
export interface FuzzDumpSceneOptions {
  /** Returns the colors to draw in; a new value repaints the board. */
  readonly palette: () => TrayPalette;
  /** Takes where the board now lies on the canvas, in CSS pixels. */
  readonly onLayout: (board: CssRect) => void;
}

/**
 * Draws Fuzz Dump's board: for now the empty tray, laid out again as the
 * canvas or the chrome over it changes, and painted again in a new palette.
 */
export class FuzzDumpScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the tray and its wall. */
  tray!: TrayPainter;

  /** The canvas as the board was last laid out on it. */
  private viewport!: Viewport;
  /** The palette the board was last painted in. */
  private painted!: TrayPalette;

  constructor(
    private readonly options: FuzzDumpSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("fuzz-dump-scene");
    super(key);
    this.key = key;
  }

  /** Builds the board and lays it out. */
  create(): void {
    this.painted = this.options.palette();
    this.tray = new TrayPainter(this, this.add.layer());
    this.layOut();
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Paints the board again in a new palette, and lays it out again on a new
   * canvas or under new chrome. It allocates nothing but then.
   */
  override update(): void {
    const palette = this.options.palette();
    if (palette !== this.painted) {
      this.painted = palette;
      this.tray.paint(palette);
    }
    if (this.moved()) this.layOut();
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
    const metrics = boardMetrics(this.viewport);
    this.tray.layout(metrics, this.painted);
    this.options.onLayout(metrics.css);
  }
}

/** Returns what builds a Fuzz Dump scene, for the canvas to show. */
export function makeFuzzDumpScene(
  options: FuzzDumpSceneOptions,
): (surroundings: SceneSurroundings) => FuzzDumpScene {
  return (surroundings) => new FuzzDumpScene(options, surroundings);
}
