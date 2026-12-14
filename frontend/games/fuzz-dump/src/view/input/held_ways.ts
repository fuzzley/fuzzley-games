import { HeldKeys } from "@fz/core/keys";
import type { Command, HeldWay } from "../../rules/play/commands";

/** The way across the rules hold, as the left and right held steer: left, neither, or right. */
const ACROSS: Readonly<Record<-1 | 0 | 1, readonly HeldWay[]>> = {
  [-1]: ["left"],
  0: [],
  1: ["right"],
};

/**
 * Holds the clump going the ways the keys or the buttons held ask, as the
 * rules' holds and let-gos: down while one for it is held, and of left and
 * right the one pressed last while both are, so the rules hold at most one
 * way across at a time.
 *
 * The keys and the buttons may share one, each pressed by names of their
 * own that no other's match, so a key and a button held together hold as
 * two keys would. The rules' clock repeats a way held, so a key held
 * repeats nothing here.
 */
export class HeldWays {
  /** The way each key or button pressed holds, by its name. */
  private readonly ways = new Map<string, HeldWay>();
  /** Each key or button held, by its name, as the way it holds. */
  private readonly held = new HeldKeys<HeldWay>(
    (name) => this.ways.get(name) ?? null,
  );

  /** Takes a key or a button pressed, by its name, and the way it holds, and returns what it changes of the ways held, which may be nothing. */
  press(name: string, way: HeldWay): readonly Command[] {
    this.ways.set(name, way);
    return this.change(() => {
      this.held.press(name);
    });
  }

  /** Takes a key or a button let go, by its name, and returns what it changes of the ways held. */
  release(name: string): readonly Command[] {
    return this.change(() => {
      this.held.release(name);
    });
  }

  /**
   * Forgets every key and button held, as the player looks away, since
   * their release may never come, and returns the let-go of each way held.
   */
  letGo(): readonly Command[] {
    return this.change(() => {
      this.held.letGo();
    });
  }

  /** Does something to what is held, and returns the let-go of each way it stops holding, then the hold of each it starts. */
  private change(act: () => void): readonly Command[] {
    const before = this.waysHeld();
    act();
    const after = this.waysHeld();
    return [
      ...before
        .filter((way) => !after.includes(way))
        .map((way): Command => ({ type: "letGo", way })),
      ...after
        .filter((way) => !before.includes(way))
        .map((way): Command => ({ type: "hold", way })),
    ];
  }

  /** Returns the ways the rules hold the clump going: the way across that wins, and down. */
  private waysHeld(): readonly HeldWay[] {
    return [
      ...ACROSS[this.held.axis("left", "right")],
      ...(this.held.isHeld("down") ? (["down"] as const) : []),
    ];
  }
}
