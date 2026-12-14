import { Countdown } from "@fz/core/clock";

/** The number the count back into play starts at (C13). */
export const COUNT_FROM = 3;

/** How long each number of the count back into play shows, in milliseconds. */
export const COUNT_STEP_MS = 600;

/** Describes a number the count shows. */
export interface CountNumber {
  readonly what: "number";
  readonly count: number;
}

/** Describes what a frame of the count brings: the number it moved on to, or its end. */
export type CountStep = CountNumber | { readonly what: "done" };

/**
 * Counts 3, 2, 1 back into play as the board's frames pass, each number
 * for {@link COUNT_STEP_MS}, so the clump moves again only once the count is
 * done (C13).
 *
 * The game starts it as the player resumes, and hands it each frame's time
 * while it counts, showing each number it hands back on the card with the
 * `count` sound, and going on with the game once it hands back its end. A
 * pause stops it, so Resume counts from 3 again.
 */
export class ResumeCount {
  private readonly clock = new Countdown();
  private shown: number | null = null;

  /** The number the count shows, or null while it isn't counting. */
  get count(): number | null {
    return this.shown;
  }

  /**
   * Starts the count at its first number, which it returns as
   * {@link advance} returns the rest, afresh whether or not it was counting.
   */
  start(): CountNumber {
    this.shown = COUNT_FROM;
    this.clock.start();
    return { what: "number", count: COUNT_FROM };
  }

  /** Stops the count, as a pause does, so it shows no number until it starts again. */
  stop(): void {
    this.shown = null;
    this.clock.stop();
  }

  /**
   * Counts a frame's time, and returns the number the count moves on to, or
   * its end, where the frame reaches either: null for a frame that reaches
   * neither, and for any while it isn't counting.
   *
   * A frame's time past a number's step is not carried into the next, so a
   * long frame moves the count on by one number at most.
   */
  advance(deltaMs: number): CountStep | null {
    if (this.shown === null || !this.clock.count(deltaMs, COUNT_STEP_MS)) {
      return null;
    }
    if (this.shown <= 1) {
      this.shown = null;
      return { what: "done" };
    }
    this.shown -= 1;
    this.clock.start();
    return { what: "number", count: this.shown };
  }
}
