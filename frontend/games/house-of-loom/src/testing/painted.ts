// A picture taken, painted for a spec: the setup's canvas hands it over on a
// task of the page's own timer, as a browser's does, which a spec's fake
// timers leave running. `painted()` waits for it, and `printRisen()` waits
// for it and then moves a still clock on until its print rises.

import { FEEL } from "../view/moment/feel";

/**
 * The page's own timer, taken as the setup loads, before a spec can fake
 * it: the setup's canvas hands its pictures over on it, and `painted()`
 * waits on it.
 */
export const { setTimeout: pageTimeout } = globalThis;

/** Waits out a task of the page's own timer. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    pageTimeout(resolve);
  });
}

/**
 * Waits for a picture just taken to be painted, the spec's fake clock
 * standing still meanwhile: the canvas hands it over on a task of its own,
 * which the promises the picture set going ask for only after this asks
 * for its first, so it waits out a second.
 *
 * Only a picture whose parts have arrived is painted so soon. One of a
 * room waits for the house's drawings first, which a spec awaits before
 * this.
 */
export async function painted(): Promise<void> {
  await nextTask();
  await nextTask();
}

/**
 * Lets the page settle, Your picture's chunk fetched where it is wanted,
 * then a picture just taken be painted and the spec's still clock pass on
 * until its print rises, as its moment's flash is over unless the spec
 * says when, and the page settle again.
 */
export async function printRisen(
  settle: () => Promise<void>,
  afterMs: number = FEEL.flashMs,
): Promise<void> {
  await settle();
  await painted();
  await vi.advanceTimersByTimeAsync(afterMs);
  await settle();
}
