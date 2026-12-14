import type { TouchFeel } from "./touch";

/** Describes where a finger is on the canvas, in CSS pixels, and when, in milliseconds of the scene's clock. */
export interface PointerSample {
  readonly x: number;
  readonly y: number;
  readonly atMs: number;
}

/** Names the way a drag goes: across, down or up. */
export type DragWay = "across" | "down" | "up";

/**
 * Follows a finger from where it was put down: whether it may still tap,
 * and, once it travels too far to, the way the drag goes, which the way it
 * has gone by then decides, and which stays (C10).
 */
export class Finger {
  /** Where and when the finger was put down. */
  readonly from: PointerSample;
  /** The way the drag goes, or null while the finger may still tap. */
  private way: DragWay | null = null;

  /**
   * Follows a finger put down at a place and a moment, by the numbers
   * given, keeping a copy of the sample, which may be written over.
   */
  constructor(
    from: PointerSample,
    private readonly touch: TouchFeel,
  ) {
    this.from = { x: from.x, y: from.y, atMs: from.atMs };
  }

  /**
   * Takes the finger at a moment, and returns the way the drag goes,
   * decided now or before, or null while the finger may still tap.
   */
  follow(at: PointerSample): DragWay | null {
    if (this.way !== null) return this.way;
    const dx = at.x - this.from.x;
    const dy = at.y - this.from.y;
    const across = Math.abs(dx);
    if (Math.max(across, Math.abs(dy)) < this.touch.tapTravelCss) return null;
    if (across > Math.abs(dy)) this.way = "across";
    else this.way = dy > 0 ? "down" : "up";
    return this.way;
  }

  /**
   * Takes the finger lifted at a moment, and returns whether it taps: it
   * never travelled too far to, and lifts in time.
   */
  tapsAt(lift: PointerSample): boolean {
    return (
      this.follow(lift) === null &&
      lift.atMs - this.from.atMs < this.touch.tapMs
    );
  }
}
