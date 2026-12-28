import { HeldKeys } from "@fz/core/keys";

/** What a key or a button asks for while it is held: a slide either way, or sparks. */
export const HELD_WAYS = [
  "left",
  "right",
  "sparks",
] as const satisfies readonly string[];

/** Names what a key or a button held asks for. */
export type HeldWay = (typeof HELD_WAYS)[number];

/** Describes what was asked for in passing since the last frame, beside what is held. */
export interface Presses {
  /** Whether Jolt was pressed. */
  readonly jolt: boolean;
  /** Whether sparks were asked for by a press with no hold. */
  readonly sparks: boolean;
  /** The nudges asked for by presses with no hold, added up: 1 for each to the right, and -1 for each to the left. */
  readonly nudges: number;
}

/** Holds a frame's presses as they come, and written over by the next frame's. */
type MutablePresses = { -readonly [Key in keyof Presses]: Presses[Key] };

/** The presses of a player who made none. */
const NO_PRESSES: Presses = { jolt: false, sparks: false, nudges: 0 };

/**
 * Holds what the keys and the on-screen buttons ask for, which the scene's
 * key listener and the shell's buttons write and the steering of each frame
 * reads.
 *
 * The two share one, each press by a name no other key or button has, so a
 * key and a button held together act as two keys would. Whoever hears a
 * key's own repeats drops them, so one held since before {@link letGo}
 * counts for nothing until it is pressed again.
 *
 * One let go before a frame has seen it held still asks for what it would
 * have, as a {@link tap}: a switch's press can be that short.
 */
export class HeldWays {
  /** Each way of each key and button held, by {@link codeOf}. */
  private readonly held = new HeldKeys<HeldWay>(wayOf);
  /** Those of them no frame has seen held yet, by {@link codeOf}. */
  private readonly unseen = new Set<string>();
  /** What was pressed since the last frame. */
  private readonly pressed: MutablePresses = { ...NO_PRESSES };
  /** What was pressed before the last frame, written over by the next, so reading makes nothing. */
  private readonly taken: MutablePresses = { ...NO_PRESSES };
  private letGos = 0;

  /** Which way is held: left (-1), right (1), the one pressed last while both are, or neither (0). */
  get side(): -1 | 0 | 1 {
    return this.held.axis("left", "right");
  }

  /** Whether sparks are held. */
  get sparks(): boolean {
    return this.held.isHeld("sparks");
  }

  /**
   * How many times all was let go of, a whole number, which whoever reads
   * the fingers looks at each frame: at a new number, one already down
   * counts for nothing either, until it is lifted and put down again.
   */
  get timesLetGo(): number {
    return this.letGos;
  }

  /** Takes a key or a button pressed, by its name, and all it asks for until it is let go: a slide button both its way and sparks. */
  press(name: string, ways: readonly HeldWay[]): void {
    for (const way of ways) {
      const code = codeOf(way, name);
      if (this.held.press(code)) this.unseen.add(code);
    }
  }

  /**
   * Takes a key or a button let go, by its name, which changes nothing unless
   * it was held.
   *
   * @returns Whether no frame had seen it held, which made a {@link tap} of it.
   */
  release(name: string): boolean {
    let isTap = false;
    for (const way of HELD_WAYS) {
      const code = codeOf(way, name);
      this.held.release(code);
      if (!this.unseen.delete(code)) continue;
      this.tap([way]);
      isTap = true;
    }
    return isTap;
  }

  /** Drops the hold of a key or a button, by its name, which then asks for nothing more, however short it was: as a button goes from under its finger. */
  forget(name: string): void {
    for (const way of HELD_WAYS) {
      const code = codeOf(way, name);
      this.held.release(code);
      this.unseen.delete(code);
    }
  }

  /** Takes a press with no hold, as a keyboard or a screen reader clicks a button, and all it asks for: a nudge its way, or a spark. */
  tap(ways: readonly HeldWay[]): void {
    for (const way of ways) {
      if (way === "sparks") this.pressed.sparks = true;
      else this.pressed.nudges += way === "left" ? -1 : 1;
    }
  }

  /** Takes Jolt pressed, by its key or its button. */
  pressJolt(): void {
    this.pressed.jolt = true;
  }

  /** Returns what was pressed since the last call, once a frame, which has then seen all that is held: the object returned is the same each time. */
  takePresses(): Presses {
    Object.assign(this.taken, this.pressed);
    this.forgetPresses();
    return this.taken;
  }

  /** Forgets all that is held or pressed, as a game goes on after a pause, another begins, or the player looks away, when a release may never come. */
  letGo(): void {
    this.letGos += 1;
    this.held.letGo();
    this.forgetPresses();
  }

  /** Forgets what was pressed since the last frame, and which of those held no frame has seen. */
  private forgetPresses(): void {
    Object.assign(this.pressed, NO_PRESSES);
    this.unseen.clear();
  }
}

/** Returns what a key or a button's hold of one way goes by among those held. */
function codeOf(way: HeldWay, name: string): string {
  return `${way} ${name}`;
}

/** Returns the way a code of {@link codeOf} holds. */
function wayOf(code: string): HeldWay | null {
  return HELD_WAYS.find((way) => code.startsWith(`${way} `)) ?? null;
}
