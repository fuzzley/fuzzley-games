import { itemAt } from "@fz/core/records";
import type { Command } from "../../rules/play/commands";
import { Finger, type PointerSample } from "./finger";
import type { TouchFeel } from "./touch";
import { Trail } from "./trail";

/** No command. */
const NONE: readonly Command[] = [];

/** Turns the clump, as a tap does. */
const TURN: Command = { type: "turn", way: 1 };

/** Lets go of the clump held going down, as a drag down ends. */
const LET_GO_DOWN: Command = { type: "letGo", way: "down" };

/** Moves the clump a column right. */
const MOVE_RIGHT: Command = { type: "move", by: 1 };

/** Moves the clump a column left. */
const MOVE_LEFT: Command = { type: "move", by: -1 };

/** The moves right a drag across asks at once, by how many, each made as first asked and kept. */
const MOVES_RIGHT: (readonly Command[])[] = [];

/** The moves left a drag across asks at once, by how many, each made as first asked and kept. */
const MOVES_LEFT: (readonly Command[])[] = [];

/**
 * Reads a finger's swipes on the board as commands (C10), from where it is
 * at each moment and the square's size in CSS pixels: a drag across moves
 * the clump a column for each square the finger travels, counted on from
 * where it went down, then from the edge of the last square it moved the
 * clump by, and back from the furthest it went since, so a change of way
 * takes a whole square; a drag down holds the clump going down until the
 * finger lifts, and, where Flick to drop is on, a flick down drops it; a
 * swipe up tucks it into the pocket; and a tap turns it. The drag's first
 * stretch decides its way, which then stays.
 *
 * Make one for each scene, hand it one finger at a time, and let go of the
 * finger as the player looks away, since its lifting may never come. It
 * keeps no sample it is handed, which may be written over for the next.
 */
export class SwipeReader {
  /** The finger down, or null between swipes. */
  private finger: Finger | null = null;
  /** Where across the canvas the drag counts its next square on from: where the finger went down, or the edge of the last square it moved the clump by. */
  private fromX = 0;
  /** The way the drag last moved the clump, right (1) or left (-1), or 0 before its first move. */
  private lastBy: -1 | 0 | 1 = 0;
  /** The furthest the finger has gone that way since the drag last moved the clump, which a move back is counted from. */
  private furthestX = 0;
  /** Whether the drag holds the clump going down. */
  private holdingDown = false;
  /** Whether the swipe has asked all it will, as one that pockets or drops has. */
  private done = false;
  /** Where the finger has been over the last of a flick's time. */
  private readonly trail: Trail;

  /**
   * Reads a finger by the numbers given, a flick down dropping the clump
   * while `flickDrops()`, the player's Flick to drop, says so.
   */
  constructor(
    readonly touch: TouchFeel,
    private readonly flickDrops: () => boolean,
  ) {
    this.trail = new Trail(touch.flickMs);
  }

  /**
   * Takes a finger put down, and returns what it asks at once: nothing, but
   * the let-go of a hold that a finger whose lifting never came still kept.
   */
  press(sample: PointerSample): readonly Command[] {
    const released = this.letGo();
    this.finger = new Finger(sample, this.touch);
    this.fromX = sample.x;
    this.lastBy = 0;
    this.furthestX = sample.x;
    this.trail.clear();
    this.trail.add(sample);
    return released;
  }

  /** Takes the finger moved, and returns what the move asks. */
  drag(sample: PointerSample, squareCss: number): readonly Command[] {
    const finger = this.finger;
    if (finger === null || this.done) return NONE;
    this.trail.add(sample);
    switch (finger.follow(sample)) {
      case null:
        return NONE;
      case "across":
        return this.across(sample.x, squareCss);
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
    this.holdingDown = false;
    this.done = false;
    this.trail.clear();
    return released;
  }

  /**
   * Returns a move back for each whole square the finger has come back
   * from the furthest it went since the last move, or else a move on for
   * each whole square it is past the edge the drag counts on from.
   */
  private across(x: number, squareCss: number): readonly Command[] {
    const square = this.touch.columnSquares * squareCss;
    if ((x - this.furthestX) * this.lastBy > 0) this.furthestX = x;
    const back = Math.trunc(((this.furthestX - x) * this.lastBy) / square);
    if (back > 0) {
      this.fromX = this.furthestX - this.lastBy * back * square;
      return this.moved(this.lastBy > 0 ? -1 : 1, back, x);
    }
    const on = Math.trunc((x - this.fromX) / square);
    if (on === 0) return NONE;
    this.fromX += on * square;
    return this.moved(on > 0 ? 1 : -1, Math.abs(on), x);
  }

  /**
   * Notes the way the clump moved and where across the canvas the finger
   * is, which a move back counts from next, and returns that many moves
   * that way.
   */
  private moved(by: -1 | 1, count: number, x: number): readonly Command[] {
    this.lastBy = by;
    this.furthestX = x;
    return movesOf(by, count);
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
    const then = this.trail.earliest() ?? sample;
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

/** Returns so many moves a column one way, a list made as first asked and kept. */
function movesOf(by: -1 | 1, count: number): readonly Command[] {
  const lists = by > 0 ? MOVES_RIGHT : MOVES_LEFT;
  const move = by > 0 ? MOVE_RIGHT : MOVE_LEFT;
  while (lists.length <= count) {
    lists.push(Array.from({ length: lists.length }, () => move));
  }
  return itemAt(lists, count);
}
