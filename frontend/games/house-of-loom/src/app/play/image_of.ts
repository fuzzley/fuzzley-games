import { type Painting, svgOf } from "@fz/phaser/shapes";

/** Returns a painting as an image's address: `svgOf()` written into a `data:` URL. */
export function imageOf(painting: Painting): string {
  return `data:image/svg+xml,${encodeURIComponent(svgOf(painting))}`;
}

/** Returns a painting as a CSS image, `url()` of {@link imageOf}, as a mask or a background takes it. */
export function cssImageOf(painting: Painting): string {
  return `url("${imageOf(painting)}")`;
}
