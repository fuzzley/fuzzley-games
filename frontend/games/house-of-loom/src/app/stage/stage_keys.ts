// The stage's keys, as the design lists them (C19): Z is Undo, S is Surprise
// me, D is Done, C charges the fur a level and H opens the house card, as
// House does, read by where the key lies on the keyboard, `event.code`, so
// they sit in the same place on every layout.
// Enter on the fuzzball, a click, is the fuzzball's button's own.

import { type ShortcutModifiers, isShortcut } from "@fz/core/keys";
import type { Tap } from "../../rules/game/act";

/** Describes a key pressed, as a `keydown` event has it. */
export interface StageKeyPress extends ShortcutModifiers {
  readonly code: string;
  readonly repeat: boolean;
}

/** The tap Z plays: Undo. */
const UNDO: Tap = { kind: "undo" };

/** The tap S plays: Surprise me. */
const SURPRISE: Tap = { kind: "surprise" };

/** The tap D plays: Done, which judges the visit in play where it is played, and does nothing elsewhere. */
const DONE: Tap = { kind: "done" };

/** The tap C plays: the fur's static a level up, as Enter on the fuzzball steps it. */
const STEP: Tap = { kind: "step" };

/** The tap H plays: House, which opens the house card over where the player is. */
const HOUSE: Tap = { kind: "house" };

/**
 * Returns the tap a key pressed plays on the stage, or null for a key the
 * stage doesn't play, one held down and repeating, and one pressed with
 * Ctrl, Alt or Cmd, which is the browser's shortcut.
 */
export function stageTapOf(press: StageKeyPress): Tap | null {
  if (press.repeat || isShortcut(press)) return null;
  switch (press.code) {
    case "KeyZ":
      return UNDO;
    case "KeyS":
      return SURPRISE;
    case "KeyD":
      return DONE;
    case "KeyC":
      return STEP;
    case "KeyH":
      return HOUSE;
    default:
      return null;
  }
}
