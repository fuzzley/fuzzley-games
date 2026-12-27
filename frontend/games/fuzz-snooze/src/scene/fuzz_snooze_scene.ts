import type { SceneSurroundings } from "@fz/phaser/host";
import type { CssRect, Viewport } from "@fz/phaser/layout";
import {
  canvasChanged,
  onFirstFrame,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import { Scene } from "phaser";
import { layoutOf } from "../view/board/layout";
import type { SkyPalette } from "../view/colors/palette";
import { SkyPainter } from "./painters/sky_painter";

/** What the scene asks of the shell, and tells it. */
export interface FuzzSnoozeSceneOptions {
  /** Returns the colors to draw in; a new value repaints the sky. */
  readonly palette: () => SkyPalette;
  /** Takes where the sky now lies on the canvas, in CSS pixels. */
  readonly onLayout: (sky: CssRect) => void;
}

/**
 * Draws Fuzz Snooze's sky, laid out again as the canvas or the chrome over
 * it changes, and painted again in a new palette.
 */
export class FuzzSnoozeScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the sky's ground and its edge. */
  sky!: SkyPainter;

  /** The canvas as the sky was last laid out on it. */
  private viewport!: Viewport;
  /** The palette the sky was last painted in. */
  private painted!: SkyPalette;

  constructor(
    private readonly options: FuzzSnoozeSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("fuzz-snooze-scene");
    super(key);
    this.key = key;
  }

  /** Builds the sky, paints it and lays it out. */
  create(): void {
    this.sky = new SkyPainter(this, this.add.layer());
    this.paint(this.options.palette());
    this.layOut();
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Paints the sky again in a new palette, and lays it out again on a new
   * canvas or under new chrome. It allocates nothing but then.
   */
  override update(): void {
    const palette = this.options.palette();
    if (palette !== this.painted) this.paint(palette);
    if (this.moved()) this.layOut();
  }

  /** Returns whether the canvas, its pixel ratio or the chrome over it changed. */
  private moved(): boolean {
    return (
      canvasChanged(this, this.viewport) ||
      this.viewport.insets !== this.surroundings.insets()
    );
  }

  /** Paints the sky in a palette, and keeps it to tell a new one by. */
  private paint(palette: SkyPalette): void {
    this.painted = palette;
    this.sky.paint(palette);
  }

  /** Works out where the sky lies, puts it there, and tells the shell where. */
  private layOut(): void {
    this.viewport = viewportOf(this, this.surroundings.insets());
    const layout = layoutOf(this.viewport);
    this.sky.place(layout);
    this.options.onLayout(layout.css);
  }
}

/** Returns what builds a Fuzz Snooze scene, for the canvas to show. */
export function makeFuzzSnoozeScene(
  options: FuzzSnoozeSceneOptions,
): (surroundings: SceneSurroundings) => FuzzSnoozeScene {
  return (surroundings) => new FuzzSnoozeScene(options, surroundings);
}
