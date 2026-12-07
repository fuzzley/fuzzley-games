// Synthetic 2D pixel buffer painter for jsdom specs of `inspectPage()`: paints
// the rounded stage backdrop and fur disc into an offscreen pixel array so
// corner rounding and fuzzball button alignment checks run without Chrome.

/** A rectangle, in CSS px from the window's top left: its left, top, width and height. */
export type Box = readonly [
  left: number,
  top: number,
  width: number,
  height: number,
];

/** A color as RGB, each from 0 to 255. */
type Color = readonly [red: number, green: number, blue: number];

/** Describes the stage geometry and pixel dimensions needed to paint a synthetic canvas. */
export interface StagePaint {
  readonly pixels: readonly [width: number, height: number];
  readonly canvas: Box;
  readonly stage: Box;
  readonly rounding: number;
  readonly drawnRound: boolean;
  readonly fur: Box | null;
}

/** The color the scene draws the stage's backdrop in, and the fur's, as RGB. */
const BACKDROP: Color = [27, 42, 74];
const FUR: Color = [139, 85, 210];

/** The pixels of each stage drawn, by what it was drawn from: most specs lay out the same stage, and drawing its 100,000 pixels or more again for each is slow. */
const STAGES_DRAWN = new Map<string, Uint8ClampedArray>();

/** Returns whether a point of the window lies outside a box whose corners are rounded by a radius. */
function outsideRounded(
  x: number,
  y: number,
  [left, top, across, down]: Box,
  radius: number,
): boolean {
  const nearestX = Math.min(Math.max(x, left + radius), left + across - radius);
  const nearestY = Math.min(Math.max(y, top + radius), top + down - radius);
  return (x - nearestX) ** 2 + (y - nearestY) ** 2 > radius ** 2;
}

/**
 * Returns the pixels the stage's canvas drew, as Chrome's does: the
 * backdrop over the stage, its corners rounded where the scene drew them
 * so, and the fur where the scene drew it, opaque, and nothing past the
 * stage.
 *
 * The array is kept for every spec that lays out the same stage: copy it
 * before anything may write to it.
 */
function stagePixels(laid: StagePaint): Uint8ClampedArray {
  const key = JSON.stringify([
    laid.pixels,
    laid.canvas,
    laid.stage,
    laid.rounding,
    laid.drawnRound,
    laid.fur,
  ]);
  const drawn = STAGES_DRAWN.get(key);
  if (drawn !== undefined) return drawn;
  const [width, height] = laid.pixels;
  const scale = width / laid.canvas[2];
  const data = new Uint8ClampedArray(width * height * 4);
  const rounding = laid.drawnRound ? laid.rounding : 0;
  /** Paints a box of the window, as the canvas lies in it, in a color, only inside the stage, its corners rounded where the scene drew them so. */
  const paint = (
    [left, top, across, down]: Box,
    [red, green, blue]: Color,
  ): void => {
    const x0 = Math.round((left - laid.canvas[0]) * scale);
    const y0 = Math.round((top - laid.canvas[1]) * scale);
    for (
      let y = Math.max(0, y0);
      y < Math.min(height, y0 + down * scale);
      y++
    ) {
      for (
        let x = Math.max(0, x0);
        x < Math.min(width, x0 + across * scale);
        x++
      ) {
        const atX = laid.canvas[0] + (x + 0.5) / scale;
        const atY = laid.canvas[1] + (y + 0.5) / scale;
        if (outsideRounded(atX, atY, laid.stage, rounding)) continue;
        const at = (y * width + x) * 4;
        data[at] = red;
        data[at + 1] = green;
        data[at + 2] = blue;
        data[at + 3] = 255;
      }
    }
  };
  if (laid.fur !== null) {
    paint(laid.stage, BACKDROP);
    paint(laid.fur, FUR);
  }
  STAGES_DRAWN.set(key, data);
  return data;
}

/** Has a canvas copy what the stage's canvas drew, as Chrome's does. */
export function drawStage(laid: StagePaint): void {
  const data = stagePixels(laid);
  const context = {
    drawImage: (): void => undefined,
    getImageData: (): { data: Uint8ClampedArray } => ({ data: data.slice() }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    // jsdom draws nothing on a canvas: this stands in for Chrome's 2D
    // context, giving a copy of the pixels the stage's canvas drew, as
    // Chrome's does, so the drawing kept for the next spec stays as drawn.
    context as unknown as CanvasRenderingContext2D,
  );
}
