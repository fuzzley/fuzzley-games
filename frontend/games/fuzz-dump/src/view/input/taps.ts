import type { Command } from "../../rules/play/commands";
import type { BoardLayout } from "../board/layout";
import { Finger, type PointerSample } from "./finger";
import type { TouchFeel } from "./touch";

/**
 * Returns what a tap at a place across the canvas asks, in device pixels,
 * as the board is laid out: a move to the lane tapped, which the rules make
 * a drop where the lane is one of the clump's own, or null for a tap beside
 * every lane.
 *
 * It asks the rules for no room, since `moveTo` leaves to them how far the
 * clump has room to go, and which columns are its own.
 */
export function columnTap(x: number, layout: BoardLayout): Command | null {
  const column = layout.lanes.findIndex(
    (lane) => x >= lane.x && x < lane.x + lane.width,
  );
  return column < 0 ? null : { type: "moveTo", column };
}

/**
 * Reads a finger's taps on the board as Tap a column plays them (C10): a
 * tap sends the clump to the column under where the finger went down, or
 * drops it on one of its own, and a finger that drags or stays down asks
 * nothing.
 *
 * Make one for each scene, hand it one finger at a time, and let go of the
 * finger as the player looks away, since its lifting may never come. It
 * keeps no sample it is handed, which may be written over for the next.
 */
export class ColumnTapReader {
  /** The finger down, or null between taps. */
  private finger: Finger | null = null;

  /** Reads a finger by the numbers given. */
  constructor(readonly touch: TouchFeel) {}

  /** Takes a finger put down, in CSS pixels on the canvas. */
  press(sample: PointerSample): void {
    this.finger = new Finger(sample, this.touch);
  }

  /** Takes the finger moved, which may take it too far to tap. */
  drag(sample: PointerSample): void {
    this.finger?.follow(sample);
  }

  /**
   * Takes the finger lifted, and returns what its tap asks of the board as
   * it is laid out, or null where it didn't tap, or tapped beside every
   * lane.
   */
  lift(sample: PointerSample, layout: BoardLayout): Command | null {
    const finger = this.finger;
    this.finger = null;
    if (!finger?.tapsAt(sample)) return null;
    return columnTap(finger.from.x * layout.pixelRatio, layout);
  }

  /** Forgets the finger down, asking nothing, as the player looks away. */
  letGo(): void {
    this.finger = null;
  }
}
