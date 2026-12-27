import { cssHex } from "@fz/phaser/color";
import { fontFamilyOf } from "@fz/phaser/measure";
import { DrawnPool, onContextRestored, whenFaceLoads } from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import type { GameObjects, Scene, Types } from "phaser";
import { LINE_LOOK, chainWords, pointsWords } from "../../view/art/score_lines";
import type { EffectDraw } from "../../view/board/frame";
import type { ArtPalette } from "../../view/colors/art_palette";

/** A line the frame draws over the board: a clear's points or a chain's mark. */
type LineDraw = Extract<EffectDraw, { what: "score" | "chain" }>;

/** Describes a line's text, and what it was last written to show: a clear's points or a chain's mark, and its number, or nothing yet. */
interface Line {
  readonly text: GameObjects.Text;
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
  private readonly pool: DrawnPool<Line>;
  /** The family the lines are written in: the page's, as the canvas has it. */
  private readonly family: string;
  /** How the lines are written now. */
  private style: LineStyle;

  /** Makes the pool in a layer, written at a scale in a palette. */
  constructor(
    scene: Scene,
    layer: GameObjects.Layer,
    palette: ArtPalette,
    scale: ArtScale,
  ) {
    this.family = fontFamilyOf(scene.game.canvas);
    this.style = styleOf(palette, scale);
    this.pool = new DrawnPool(
      MOST_LINES,
      (): Line => {
        const text = scene.add.text(0, 0, "", this.textStyle());
        layer.add(text.setVisible(false));
        return { text, what: null, value: 0 };
      },
      ({ text }) => text.setVisible(false),
    );
    const writeAgain = (): void => {
      for (const text of this.texts) text.style.update(true);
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
    return this.pool.all.map(({ text }) => text);
  }

  /** Writes the lines again at a scale in a palette, unless their size and colors stay as they are. */
  paint(palette: ArtPalette, scale: ArtScale): void {
    const style = styleOf(palette, scale);
    if (sameStyle(style, this.style)) return;
    this.style = style;
    const written = this.textStyle();
    for (const text of this.texts) text.setStyle(written);
  }

  /** Draws each line of a frame's effects, and hides those the frame before drew that this one doesn't. */
  draw(effects: readonly EffectDraw[]): void {
    const { pool } = this;
    pool.begin();
    for (const effect of effects) {
      if (effect.what === "score" || effect.what === "chain") {
        show(pool.next(), effect);
      }
    }
    pool.end();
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

/** Shows a line as the frame draws it, writing its words only where they changed. */
function show(line: Line, draw: LineDraw): void {
  const { text } = line;
  const value = draw.what === "score" ? draw.points : draw.times;
  if (line.what !== draw.what || line.value !== value) {
    line.what = draw.what;
    line.value = value;
    text.setText(
      draw.what === "score" ? pointsWords(value) : chainWords(value),
    );
  }
  // Whole pixels, so the text's canvas shows a pixel to a pixel, crisp.
  text
    .setPosition(
      Math.round(draw.at.x - text.width / 2),
      Math.round(draw.at.y - text.height / 2),
    )
    .setAlpha(draw.alpha)
    .setVisible(true);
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
