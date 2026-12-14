// The keys the board is played by, the design's (C10) and those every game
// shares, each read by its place on the keyboard (`event.code`), so Z, X
// and C stay side by side on any layout.

import { type ShortcutModifiers, isShortcut } from "@fz/core/keys";
import { RUN_KEYS } from "@fz/core/run";
import type { HeldWay } from "../../rules/play/commands";
import type { BoardCommand } from "./commands";
import { HeldWays } from "./held_ways";

/** Holds what a key's meaning depends on, as a `KeyboardEvent` has it. */
export interface KeyPress extends ShortcutModifiers {
  /** The key's place on the keyboard. */
  readonly code: string;
  /** Whether it repeats as it is held. */
  readonly repeat: boolean;
}

/** No command. */
const NONE: readonly BoardCommand[] = [];

/** Turns the clump back, as Z does, and Ctrl pressed alone. */
const TURN_BACK: BoardCommand = { type: "turn", way: -1 };

/** The way each key held holds the clump going: ← and → across, and ↓ down. */
const HELD_KEYS: ReadonlyMap<string, HeldWay> = new Map<string, HeldWay>([
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["ArrowDown", "down"],
]);

/** What each key the board answers asks as it is pressed, but those held and Ctrl. */
const KEYS: ReadonlyMap<string, BoardCommand> = new Map<string, BoardCommand>([
  ["ArrowUp", { type: "turn", way: 1 }],
  ["KeyX", { type: "turn", way: 1 }],
  ["KeyZ", TURN_BACK],
  ["Space", { type: "drop" }],
  ["KeyC", { type: "pocket" }],
  ["ShiftLeft", { type: "pocket" }],
  ["ShiftRight", { type: "pocket" }],
  ["KeyS", { type: "shake" }],
  ...Object.entries(RUN_KEYS),
]);

/** The Ctrl keys, which turn the clump back as one is let go, pressed alone. */
const CTRL_KEYS: readonly string[] = ["ControlLeft", "ControlRight"];

/**
 * Reads the keys pressed and let go on the board as what they ask of the
 * game: ← → ↓ hold the clump going while held, ↑ or X turns it, Z or Ctrl
 * pressed alone turns it back, Space drops it, C or Shift tucks it into the
 * pocket, S shakes the pile, and the keys every game shares pause and go
 * on.
 *
 * It leaves to the browser any key pressed with Ctrl, Alt or Meta, so Ctrl
 * turns back only as it is let go with nothing else done since it went
 * down: no other key pressed, and no turn of the wheel or press of the
 * pointer, which the scene hands it ({@link interrupt}). Make one for each
 * scene, and let go of the keys as the player looks away, since their
 * release may never come.
 */
export class KeyReader {
  /** The Ctrl key down, by its code, while nothing else has been done since, or null. */
  private ctrlAlone: string | null = null;

  /**
   * Starts with no key down, holding the ways the arrows ask in `held`,
   * which the buttons may share, so a key and a button held together hold
   * as two keys would.
   */
  constructor(private readonly held: HeldWays = new HeldWays()) {}

  /**
   * Takes a key pressed, and returns what it asks; or null for a key the
   * game leaves to the browser, as it does Ctrl itself and any key pressed
   * with Ctrl, Alt or Meta. A key's repeats ask nothing, as the rules
   * repeat a way held, not even of an arrow whose hold was let go.
   */
  press(key: KeyPress): readonly BoardCommand[] | null {
    if (!key.repeat) this.ctrlAlone = null;
    if (CTRL_KEYS.includes(key.code)) {
      if (!key.repeat && !key.altKey && !key.metaKey) this.ctrlAlone = key.code;
      return null;
    }
    if (isShortcut(key)) return null;
    const way = HELD_KEYS.get(key.code);
    if (way !== undefined) {
      return key.repeat ? NONE : this.held.press(key.code, way);
    }
    const command = KEYS.get(key.code);
    if (command === undefined) return null;
    return key.repeat ? NONE : [command];
  }

  /** Takes a key let go, by its place on the keyboard, and returns what it asks. */
  release(code: string): readonly BoardCommand[] {
    if (code === this.ctrlAlone) {
      this.ctrlAlone = null;
      return [TURN_BACK];
    }
    return this.held.release(code);
  }

  /**
   * Takes something else the player did while a key was down, such as a
   * turn of the wheel or a press of the pointer, so Ctrl let go after it
   * turns nothing back.
   */
  interrupt(): void {
    this.ctrlAlone = null;
  }

  /**
   * Forgets every key down, and every button held that shares its
   * HeldWays, as the player looks away, and returns the let-go of each way
   * they held, for the rules to stop holding it.
   */
  letGo(): readonly BoardCommand[] {
    this.ctrlAlone = null;
    return this.held.letGo();
  }
}
