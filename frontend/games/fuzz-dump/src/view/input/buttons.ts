import {
  type Command,
  HELD_WAYS,
  type HeldWay,
} from "../../rules/play/commands";
import { HeldWays } from "./held_ways";

/**
 * Every button the shell shows for the game in play (C10): ← → ↓, each
 * named for the way it holds the clump going, ↻ Turn, ↺, Drop, Pocket and
 * Shake. Pause is the game bar's own.
 */
export const BOARD_BUTTONS = [
  ...HELD_WAYS,
  "turn",
  "turnBack",
  "drop",
  "pocket",
  "shake",
] as const satisfies readonly string[];

/** A button the shell shows for the game in play, such as "drop". */
export type BoardButton = (typeof BOARD_BUTTONS)[number];

/** What each button but those held asks as it is pressed. */
const PRESSED: Readonly<Record<Exclude<BoardButton, HeldWay>, Command>> = {
  turn: { type: "turn", way: 1 },
  turnBack: { type: "turn", way: -1 },
  drop: { type: "drop" },
  pocket: { type: "pocket" },
  shake: { type: "shake" },
};

/**
 * Reads the shell's buttons, pressed and let go, as what they ask of the
 * game in play: ← → ↓ hold the clump going while held, as the keys do, so
 * the rules repeat each, and the way across pressed last wins while two are
 * held; ↻ Turn turns the clump, ↺ turns it back, Drop drops it, Pocket
 * tucks it into the pocket and Shake shakes the pile, each as it is
 * pressed.
 *
 * Make one for the buttons, and let go of them as the player looks away,
 * since a finger's lifting may never come.
 */
export class ButtonReader {
  /**
   * Starts with no button held, holding the ways ← → ↓ ask in `held`,
   * which the keys may share, so a button and a key held together hold as
   * two keys would.
   */
  constructor(private readonly held: HeldWays = new HeldWays()) {}

  /** Takes a button pressed, and returns what it asks. */
  press(button: BoardButton): readonly Command[] {
    return isHeld(button) ? this.held.press(button, button) : [PRESSED[button]];
  }

  /** Takes a button let go, and returns what it asks: the let-go of a way it held, if any. */
  release(button: BoardButton): readonly Command[] {
    return this.held.release(button);
  }

  /**
   * Forgets every button held, and every key down that shares its
   * HeldWays, as the player looks away, and returns the let-go of each way
   * they held, for the rules to stop holding it.
   */
  letGo(): readonly Command[] {
    return this.held.letGo();
  }
}

/** Returns whether a button holds the clump going while held, as ← → ↓ do, each named for its way. */
function isHeld(button: BoardButton): button is HeldWay {
  return HELD_WAYS.some((way) => way === button);
}
