import type { Command } from "../../rules/play/commands";
import type { TouchFeel } from "./touch";

/** Describes where a finger is on the canvas, in CSS pixels, and when, in milliseconds of the scene's clock. */
export interface PointerSample {
  readonly x: number;
  readonly y: number;
  readonly atMs: number;
}

/** No command. */
const NONE: readonly Command[] = [];

/**
 * Reads a finger's swipes on the board as commands, from where it is at
 * each moment and the square's size in CSS pixels.
 *
 * Make one for each scene, and let go of the finger as the player looks
 * away, since its lifting may never come.
 *
 * Stand-in (V4): it reads no swipe, and hands back no command.
 */
export class SwipeReader {
  /** Reads a finger by the numbers given. */
  constructor(readonly touch: TouchFeel) {}

  /** Takes a finger put down, and returns what it asks at once. */
  press(_sample: PointerSample, _squareCss: number): readonly Command[] {
    return NONE;
  }

  /** Takes the finger moved, and returns what the move asks. */
  drag(_sample: PointerSample, _squareCss: number): readonly Command[] {
    return NONE;
  }

  /** Takes the finger lifted, and returns what the swipe asks as it ends. */
  lift(_sample: PointerSample, _squareCss: number): readonly Command[] {
    return NONE;
  }

  /** Forgets the finger down, asking nothing, as the player looks away. */
  letGo(): void {
    // A stand-in holds no finger.
  }
}
