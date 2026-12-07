/**
 * Stands in for the browser's `Path2D`, which jsdom lacks: it draws
 * nothing and keeps the path data it was made from, so a spec compares
 * what a context was handed to fill, stroke or clip by with a
 * `new Path2D()` of the data it expects.
 */
export class RecordedPath2D {
  /** The path data it was made from, as SVG's `d` writes it, or nothing for a path made empty. */
  readonly d: string;

  constructor(path?: string | RecordedPath2D) {
    this.d = typeof path === "string" ? path : (path?.d ?? "");
  }
}
