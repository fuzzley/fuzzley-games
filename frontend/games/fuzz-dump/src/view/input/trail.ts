import { itemAt } from "@fz/core/records";
import type { PointerSample } from "./finger";

/** Describes a place on a trail, written over in place. */
type TrailPoint = { -readonly [K in keyof PointerSample]: PointerSample[K] };

/**
 * Keeps where a finger has been over the last stretch of time, the latest
 * last, in records made as first needed and written over, so following a
 * finger makes nothing. Hand it places in the order of their moments; it
 * keeps no sample it is handed, which may be written over for the next.
 */
export class Trail {
  /** The records, the places kept from `start` on, `count` of them, the rest spare. */
  private readonly points: TrailPoint[] = [];
  /** Where the earliest place kept lies among the records. */
  private start = 0;
  /** How many places it keeps. */
  private count = 0;

  /** Keeps the places of the last so many milliseconds. */
  constructor(private readonly spanMs: number) {}

  /** Forgets every place. */
  clear(): void {
    this.start = 0;
    this.count = 0;
  }

  /** Adds where the finger is now, and forgets where it was over the span before. */
  add({ x, y, atMs }: PointerSample): void {
    const { points } = this;
    while (
      this.count > 0 &&
      atMs - itemAt(points, this.start).atMs > this.spanMs
    ) {
      this.start++;
      this.count--;
    }
    if (this.start + this.count === points.length) {
      if (this.start > 0) this.moveToFront();
      else points.push({ x: 0, y: 0, atMs: 0 });
    }
    const point = itemAt(points, this.start + this.count);
    point.x = x;
    point.y = y;
    point.atMs = atMs;
    this.count++;
  }

  /**
   * Returns the earliest place it keeps, or null where it keeps none: a
   * record the next `add()` may write over, so read it before then.
   */
  earliest(): PointerSample | null {
    return this.count === 0 ? null : itemAt(this.points, this.start);
  }

  /** Moves the places kept to the front of the records, in order, the spare ones after them. */
  private moveToFront(): void {
    const { points, start } = this;
    for (let place = 0; place < this.count; place++) {
      const kept = itemAt(points, start + place);
      points[start + place] = itemAt(points, place);
      points[place] = kept;
    }
    this.start = 0;
  }
}
