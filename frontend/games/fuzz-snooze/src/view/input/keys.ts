import { type ShortcutModifiers, isShortcut } from "@fz/core/keys";
import type { HeldWay, HeldWays } from "./held_ways";

/** Describes a key pressed, as a `KeyboardEvent` has it. */
export interface KeyPress extends ShortcutModifiers {
  /** The key's place on the keyboard. */
  readonly code: string;
  /** Whether it is a held key's repeat. */
  readonly repeat: boolean;
}

/**
 * What each key asks for, by `event.code`, the key's place on the keyboard
 * rather than its letter, so A and D slide you on a QWERTY keyboard where Q
 * and D do on an AZERTY one: a way or sparks while it is held, or a jolt as
 * it is pressed.
 */
const KEYS: Readonly<Record<string, HeldWay | "jolt">> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "sparks",
  KeyX: "jolt",
  ArrowUp: "jolt",
};

/**
 * Reads the keys that steer you into what is held, which the shell's
 * buttons share.
 *
 * It leaves the keys every game shares, such as P, to whoever hears them,
 * and any key pressed with Ctrl, Alt or Meta to the browser. The player's
 * looking away is told to the {@link HeldWays}, not to it.
 */
export class KeyReader {
  constructor(private readonly held: HeldWays) {}

  /**
   * Takes a key pressed, and returns whether it steers you, so the browser
   * is to do nothing at it.
   *
   * A repeat steers you too, but asks for nothing: a key held since before
   * all was let go of counts only once it is pressed again.
   */
  press(key: KeyPress): boolean {
    const asked = KEYS[key.code];
    if (asked === undefined || isShortcut(key)) return false;
    if (key.repeat) return true;
    if (asked === "jolt") this.held.pressJolt();
    else this.held.press(key.code, [asked]);
    return true;
  }

  /** Takes a key let go, by its place on the keyboard, with Ctrl, Alt or Meta held or not. */
  release(code: string): void {
    this.held.release(code);
  }
}
