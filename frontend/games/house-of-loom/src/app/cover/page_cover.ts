// The cards the game raises by itself, as a visit's sheets and Your picture
// rise on their moments' time and Liana's welcome as the page loads, take
// their turn after the cards the player asks for, rather than rising over
// one or taking the focus from one on its way, which drops it.

import { DestroyRef, type Signal, inject, linkedSignal } from "@angular/core";
import type { BarCardOpening } from "@fz/game-ui/bar_card";
import { PageCoverService } from "./page_cover.service";

/**
 * Returns a card's opening, counting the card as covering the page from the
 * press, through its load, until it closes.
 *
 * Must be called in an injection context, whose end stops the counting.
 */
export function coveringPage(opening: BarCardOpening): BarCardOpening {
  inject(DestroyRef).onDestroy(inject(PageCoverService).cover(opening.open));
  return opening;
}

/**
 * Returns whether a card the game raises by itself is up: from when it is
 * due and the page is uncovered, until it is due no longer.
 *
 * Must be called in an injection context.
 */
export function risenWhenUncovered(due: () => boolean): Signal<boolean> {
  const cover = inject(PageCoverService);
  return linkedSignal<{ due: boolean; covered: boolean }, boolean>({
    source: () => ({ due: due(), covered: cover.covered() }),
    // Once up, it covers the page itself, and stays up.
    computation: (now, before) =>
      now.due && (before?.value === true || !now.covered),
  }).asReadonly();
}
