import { HeldKeys } from "@fz/core/keys";

/** What a key or a button asks for while it is held: a slide either way, or sparks. */
export const HELD_WAYS = [
  "left",
  "right",
  "sparks",
] as const satisfies readonly string[];

/** Names what a key or a button held asks for. */
export type HeldWay = (typeof HELD_WAYS)[number];

/**
 * Holds what the keys and the on-screen buttons ask for, which the scene's
 * key listener and the shell's buttons write and the steering of each frame
 * reads.
 *
 * The two share one, each press by a name no other key or button has, so a
 * key and a button held together act as two keys would. Whoever hears a
 * key's own repeats drops them, so one held since before {@link letGo}
 * counts for nothing until it is pressed again.
 */
export class HeldWays {
  /** Each way of each key and button held, by {@link codeOf}. */
  private readonly held = new HeldKeys<HeldWay>(wayOf);
  private joltPressed = false;
  private nudged = 0;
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
    for (const way of ways) this.held.press(codeOf(way, name));
  }

  /** Takes a key or a button let go, by its name, which changes nothing unless it was held. */
  release(name: string): void {
    for (const way of HELD_WAYS) this.held.release(codeOf(way, name));
  }

  /** Takes Jolt pressed, by its key or its button. */
  pressJolt(): void {
    this.joltPressed = true;
  }

  /** Returns whether Jolt was pressed since the last call, once a frame. */
  takeJolt(): boolean {
    const pressed = this.joltPressed;
    this.joltPressed = false;
    return pressed;
  }

  /** Takes a slide button clicked without a hold, left (-1) or right (1), as a keyboard or a screen reader presses it. */
  nudge(side: -1 | 1): void {
    this.nudged += side;
  }

  /** Returns the nudges since the last call added up, those to the left below 0, once a frame. */
  takeNudges(): number {
    const { nudged } = this;
    this.nudged = 0;
    return nudged;
  }

  /** Forgets all that is held or pressed, as a game goes on after a pause, another begins, or the player looks away, when a release may never come. */
  letGo(): void {
    this.letGos += 1;
    this.held.letGo();
    this.joltPressed = false;
    this.nudged = 0;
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
