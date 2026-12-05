// Time standing still for a spec, until it moves the clock on itself.

import { type UserEvent, userEvent } from "@testing-library/user-event";

/**
 * Has the page's timeouts and the date, which the game's clock reads,
 * stand still until the spec moves them on or the test finishes.
 *
 * Called once the page has rendered: `render` waits for the app to be
 * stable, which it never is while time stands still. Animation frames run
 * on, so the page still settles.
 */
export function stopTime(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}

/** Returns a user-event that waits on no timer between its steps, so it plays out while the clock stands still. */
export function player(): UserEvent {
  return userEvent.setup({ delay: null });
}
