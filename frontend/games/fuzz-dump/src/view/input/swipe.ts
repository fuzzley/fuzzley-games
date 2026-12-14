import type { Command } from "../../rules/play/commands";
import { Finger, type PointerSample } from "./finger";
import type { TouchFeel } from "./touch";

/** No command. */
const NONE: readonly Command[] = [];

/** Turns the clump, as a tap does. */
const TURN: Command = { type: "turn", way: 1 };

/** Lets go of the clump held going down, as a drag down ends. */
const LET_GO_DOWN: Command = { type: "letGo", way: "down" };

/**
 * Reads a finger's swipes on the board as commands (C10), from where it is
 * at each moment and the square's size in CSS pixels: a drag across moves
 * the clump a column for each square the finger travels from where it was
 * put down; a drag down holds the clump going down until the finger lifts,
 * and, where Flick to drop is on, a flick down drops it; a swipe up tucks
 * it into the pocket; and a tap turns it. The drag's first stretch decides
 * its way, which then stays.
 *
 * Make one for each scene, hand it one finger at a time, and let go of the
 * finger as the player looks away, since its lifting may never come.
 */
export class SwipeReader {
  /** The finger down, or null between swipes. */
  private finger: Finger | null = null;
  /** How many columns the drag has moved the clump, to the right, or to the left below 0. */
  private columns = 0;
  /** Whether the drag holds the clump going down. */
  private holdingDown = false;
  /** Whether the swipe has asked all it will, as one that pockets or drops has. */
  private done = false;
  /** Where the finger has been over the last of a flick's time, the latest last. */
  private trail: readonly PointerSample[] = [];

  /**
   * Reads a finger by the numbers given, a flick down dropping the clump
   * while `flickDrops()`, the player's Flick to drop, says so.
   */
  constructor(
    readonly touch: TouchFeel,
    private readonly flickDrops: () => boolean,
  ) {}

  /**
   * Takes a finger put down, and returns what it asks at once: nothing, but
   * the let-go of a hold that a finger whose lifting never came still kept.
   */
  press(sample: PointerSample, _squareCss: number): readonly Command[] {
    const released = this.letGo();
    this.finger = new Finger(sample, this.touch);
    this.trail = [sample];
    return released;
  }

  /** Takes the finger moved, and returns what the move asks. */
  drag(sample: PointerSample, squareCss: number): readonly Command[] {
    const finger = this.finger;
    if (finger === null || this.done) return NONE;
    this.trail = [...this.trail, sample].filter(
      (then) => sample.atMs - then.atMs <= this.touch.flickMs,
    );
    switch (finger.follow(sample)) {
      case null:
        return NONE;
      case "across":
        return this.across(sample.x - finger.from.x, squareCss);
      case "down":
        return this.down(sample, squareCss);
      case "up":
        return this.up(finger.from.y - sample.y, squareCss);
    }
  }

  /**
   * Takes the finger lifted, and returns what the swipe asks as it ends:
   * what its last move asks, a turn for a tap, and the let-go of the hold
   * down a drag down kept.
   */
  lift(sample: PointerSample, squareCss: number): readonly Command[] {
    const finger = this.finger;
    if (finger === null) return NONE;
    const moved = this.drag(sample, squareCss);
    const tapped = finger.tapsAt(sample) ? [TURN] : NONE;
    return [...moved, ...tapped, ...this.letGo()];
  }

  /**
   * Forgets the finger down, as the player looks away, and returns the
   * let-go of the hold down its drag kept, for the rules to stop holding it.
   */
  letGo(): readonly Command[] {
    const released = this.holdingDown ? [LET_GO_DOWN] : NONE;
    this.finger = null;
    this.columns = 0;
    this.holdingDown = false;
    this.done = false;
    this.trail = [];
    return released;
  }

  /** Returns the moves that bring the clump to a column for each square the finger is across from where it was put down. */
  private across(dx: number, squareCss: number): readonly Command[] {
    const columns = Math.trunc(dx / (this.touch.columnSquares * squareCss));
    const by = columns > this.columns ? 1 : -1;
    const moves = Array.from(
      { length: Math.abs(columns - this.columns) },
      (): Command => ({ type: "move", by }),
    );
    this.columns = columns;
    return moves;
  }

  /**
   * Returns the drop a flick down asks, after the let-go of any hold down,
   * or else the hold down a drag down starts, once.
   */
  private down(sample: PointerSample, squareCss: number): readonly Command[] {
    if (this.flicks(sample, squareCss)) {
      const released = this.holdingDown ? [LET_GO_DOWN] : NONE;
      this.holdingDown = false;
      this.done = true;
      return [...released, { type: "drop" }];
    }
    if (this.holdingDown) return NONE;
    this.holdingDown = true;
    return [{ type: "hold", way: "down" }];
  }

  /**
   * Returns whether the finger, where it is now, flicks down: far enough
   * down from where it was a flick's time ago, as near as its trail goes,
   * while Flick to drop is on.
   */
  private flicks(sample: PointerSample, squareCss: number): boolean {
    const then = this.trail[0] ?? sample;
    return (
      sample.y - then.y >= this.touch.flickSquares * squareCss &&
      this.flickDrops()
    );
  }

  /** Returns the pocket, once the finger has risen far enough from where it was put down. */
  private up(rise: number, squareCss: number): readonly Command[] {
    if (rise < this.touch.pocketSquares * squareCss) return NONE;
    this.done = true;
    return [{ type: "pocket" }];
  }
}
