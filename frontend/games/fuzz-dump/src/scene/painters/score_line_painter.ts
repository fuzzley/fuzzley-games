import { itemAt } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import { onContextRestored, whenSceneEnds } from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import type { GameObjects, Scene, Types } from "phaser";
import { LINE_LOOK, chainWords, pointsWords } from "../../view/art/score_lines";
import type { EffectDraw } from "../../view/board/frame";
import type { ArtPalette } from "../../view/colors/art_palette";

/** A line the frame draws over the board: a clear's points or a chain's mark. */
type LineDraw = Extract<EffectDraw, { what: "score" | "chain" }>;

/** Describes what a line's text was last written to show: a clear's points or a chain's mark, and its number, or nothing yet. */
interface Shown {
  what: LineDraw["what"] | null;
  value: number;
}

/** Describes how the lines are written, in device pixels and the numbers Phaser takes for colors. */
interface LineStyle {
  readonly size: number;
  readonly outline: number;
  readonly fill: number;
  readonly edge: number;
}

/** How many lines the pool is made for: a wave's points, and a later wave's mark and points. A frame that draws more grows it. */
const MOST_LINES = 3;

/** The family a canvas writes in where the page names none. */
const FALLBACK_FAMILY = "sans-serif";

/**
 * Draws the lines over the board as the frame has them, each clear's
 * points and a chain's mark, centered on its place, faded as the frame
 * has it, from a pool of `Text`s in a layer of their own, grown where a
 * frame draws more than it holds.
 *
 * Each is written in the page's font, at the board's square, in the
 * palette, and again only for other words, a new size or new colors, once
 * the page has loaded the font, or once a lost WebGL context is restored.
 */
export class ScoreLinePainter {
  /** A text for each line that may show at once. */
  private readonly pool: GameObjects.Text[] = [];
  /** What each text was last written to show. */
  private readonly shown: Shown[] = [];
  /** The family the lines are written in: the page's, as the canvas has it. */
  private readonly family: string;
  /** How the lines are written now. */
  private style: LineStyle;
  /** How many lines the last frame drew. */
  private drawn = 0;

  /** Makes the pool in a layer, written at a scale in a palette. */
  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
    palette: ArtPalette,
    scale: ArtScale,
  ) {
    this.family = familyOf(scene.game.canvas);
    this.style = styleOf(palette, scale);
    for (let line = 0; line < MOST_LINES; line++) this.grow();
    const writeAgain = (): void => {
      for (const text of this.pool) text.style.update(true);
    };
    onContextRestored(scene, writeAgain);
    whenFaceLoads(
      scene,
      `${String(LINE_LOOK.weight)} 16px ${this.family}`,
      writeAgain,
    );
  }

  /** Returns each line's text, those the last frame drew first. */
  get texts(): readonly GameObjects.Text[] {
    return this.pool;
  }

  /** Writes the lines again at a scale in a palette, unless their size and colors stay as they are. */
  paint(palette: ArtPalette, scale: ArtScale): void {
    const style = styleOf(palette, scale);
    if (sameStyle(style, this.style)) return;
    this.style = style;
    const written = this.textStyle();
    for (const text of this.pool) text.setStyle(written);
  }

  /** Draws each line of a frame's effects, and hides those the frame before drew that this one doesn't. */
  draw(effects: readonly EffectDraw[]): void {
    let lines = 0;
    for (const effect of effects) {
      if (effect.what !== "score" && effect.what !== "chain") continue;
      if (lines === this.pool.length) this.grow();
      this.show(lines, effect);
      lines++;
    }
    for (let index = lines; index < this.drawn; index++) {
      itemAt(this.pool, index).setVisible(false);
    }
    this.drawn = lines;
  }

  /** Shows the text at a place in the pool as a line the frame draws, writing its words only where they changed. */
  private show(index: number, line: LineDraw): void {
    const text = itemAt(this.pool, index);
    const shown = itemAt(this.shown, index);
    const value = line.what === "score" ? line.points : line.times;
    if (shown.what !== line.what || shown.value !== value) {
      shown.what = line.what;
      shown.value = value;
      text.setText(
        line.what === "score" ? pointsWords(value) : chainWords(value),
      );
    }
    // Whole pixels, so the text's canvas shows a pixel to a pixel, crisp.
    text
      .setPosition(
        Math.round(line.at.x - text.width / 2),
        Math.round(line.at.y - text.height / 2),
      )
      .setAlpha(line.alpha)
      .setVisible(true);
  }

  /** Makes another text in the layer, hidden till a line is shown in it. */
  private grow(): void {
    const text = this.scene.add.text(0, 0, "", this.textStyle());
    text.setVisible(false);
    this.layer.add(text);
    this.pool.push(text);
    this.shown.push({ what: null, value: 0 });
  }

  /** Returns how Phaser writes the lines now. */
  private textStyle(): Types.GameObjects.Text.TextStyle {
    const { size, outline, fill, edge } = this.style;
    return {
      fontFamily: this.family,
      fontSize: `${String(size)}px`,
      fontStyle: String(LINE_LOOK.weight),
      color: cssHex(fill),
      stroke: cssHex(edge),
      strokeThickness: outline,
    };
  }
}

/** Returns how the lines are written at a scale in a palette: in the text, outlined in the board's ground. */
function styleOf(palette: ArtPalette, { unit }: ArtScale): LineStyle {
  return {
    size: Math.round(LINE_LOOK.size * unit),
    outline: Math.round(LINE_LOOK.outline * unit),
    fill: palette.text,
    edge: palette.tray,
  };
}

/** Returns whether two ways of writing the lines are alike. */
function sameStyle(one: LineStyle, other: LineStyle): boolean {
  return (
    one.size === other.size &&
    one.outline === other.outline &&
    one.fill === other.fill &&
    one.edge === other.edge
  );
}

/** Returns the font family a canvas inherits from the page, or a canvas's own where it names none. */
function familyOf(canvas: HTMLCanvasElement): string {
  const family =
    canvas.ownerDocument.defaultView?.getComputedStyle(canvas).fontFamily ?? "";
  return family === "" ? FALLBACK_FAMILY : family;
}

/**
 * Calls `then` once the page has loaded a face, unless the scene has ended:
 * a canvas writes in a fallback rather than wait for one. A page with no
 * font loading, as jsdom's, never calls it.
 */
function whenFaceLoads(scene: Scene, face: string, then: () => void): void {
  const page = scene.game.canvas.ownerDocument;
  if (!("fonts" in page)) return;
  let ended = false;
  whenSceneEnds(scene, () => {
    ended = true;
  });
  void page.fonts.load(face).then(
    () => {
      if (!ended) then();
    },
    // A face that can't be loaded leaves the lines in the fallback.
    () => undefined,
  );
}
