import type { BoardCommand } from "./commands";

/**
 * Returns what a key asks as it is pressed or let go, by its `event.code`,
 * or null for a key the game doesn't use; `ctrlAlone` says the key is Ctrl,
 * let go with no other key pressed since it went down.
 *
 * The scene hands it no key pressed with Ctrl, Alt or Meta, which are the
 * browser's, and no key's repeat, since the rules repeat a hold.
 *
 * Stand-in (V4): no key asks anything.
 */
export function commandOfKey(
  _code: string,
  _down: boolean,
  _ctrlAlone: boolean,
): BoardCommand | null {
  return null;
}
