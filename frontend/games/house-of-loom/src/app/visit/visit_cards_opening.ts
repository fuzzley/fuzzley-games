import {
  DestroyRef,
  type ViewContainerRef,
  computed,
  effect,
  inject,
  untracked,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { onDemand } from "@fz/ui/on_demand";
import type { Place } from "../../rules/game/game";
import { goBackWhileLoading } from "../bar/back_while_loading";
import { GameService, type PlayedAt } from "../play/game.service";
import { LOAD_VISIT_CARDS } from "./load_visit_cards";

/** What the announcer says where the front door's card couldn't be loaded. */
export const FRONT_DOOR_FAILED_WORDS =
  "The front door couldn't be loaded. Check your connection and try again.";

/**
 * Loads the visits' cards, a chunk of their own, the first time the player
 * nears a visit.
 *
 * A visit is near at the house card, a tap from the front door; at the
 * front door; and with a visit in play, whose cards show as it arrives and
 * as it is done. The cards are made once, and show as the game asks.
 *
 * While they load at the front door, Esc, or another key or a press
 * outside the bar, goes back where the player came from, as Close would
 * (`goBackWhileLoading()`); the load goes on. A load that fails at the
 * front door is said, and the player goes back; one that fails elsewhere
 * is not. Either is tried again from the next place a visit nears from,
 * and as a visit is done, since the cards hold its result.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function visitCardsOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): void {
  const game = inject(GameService);
  const announcer = inject(AnnouncerService);
  const destroyRef = inject(DestroyRef);
  const load = onDemand(inject(LOAD_VISIT_CARDS), host, []);
  let made = false;

  const atFrontDoor = (): boolean => game.game().place.kind === "frontDoor";

  // Whether a visit was done since a tap played, its result left to show.
  const doneSince = (played: PlayedAt | null): boolean => {
    const last = game.lastPlayed();
    return last !== played && last?.change.kind === "judged";
  };

  const open = async (): Promise<void> => {
    const played = game.lastPlayed();
    made = await load();
    if (!made && doneSince(played)) made = await load();
    if (made || destroyRef.destroyed || !atFrontDoor()) return;
    announcer.say(FRONT_DOOR_FAILED_WORDS);
    game.play({ kind: "close" });
  };

  goBackWhileLoading(bar, () => {
    if (made || !atFrontDoor()) return;
    game.play({ kind: "close" });
  });

  // The kind of place the player is at while a visit is near, so a load
  // that failed is tried again from the next.
  const near = computed<Place["kind"] | null>(() => {
    const { place, visit } = game.game();
    const nearing =
      place.kind === "houseCard" ||
      place.kind === "frontDoor" ||
      visit !== undefined;
    return nearing ? place.kind : null;
  });
  effect(() => {
    if (near() === null || made) return;
    untracked(() => {
      void open();
    });
  });
  // A visit done shows its result from the cards, which a visit in play
  // whose load failed would leave unshown.
  effect(() => {
    if (game.lastPlayed()?.change.kind !== "judged" || made) return;
    untracked(() => {
      void open();
    });
  });
}
