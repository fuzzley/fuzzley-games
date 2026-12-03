import { paintedCanvas } from "@fz/phaser/paint";
import type { Painting } from "@fz/phaser/shapes";

/**
 * Returns a painting painted on a canvas on the device, a side's pixels
 * square, as a PNG (C16), or rejects where the canvas can't be painted or
 * makes no picture, as one the browser can't spare the memory for does.
 */
export function paintedPicture(
  painting: Painting,
  side: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Thrown in here, a canvas the page gives no 2D context rejects.
    const canvas = paintedCanvas(painting, side, side);
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error(`The canvas made no picture ${String(side)} a side.`));
      } else {
        resolve(blob);
      }
    }, "image/png");
  });
}
