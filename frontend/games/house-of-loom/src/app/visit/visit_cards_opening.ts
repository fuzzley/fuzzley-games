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
import { goBackWhileLoading } from "../help/help_opening";
import { GameService } from "../play/game.service";
import { LOAD_VISIT_CARDS } from "./load_visit_cards";

/** What the announcer says where the front door's card couldn't be loaded. */
export const FRONT_DOOR_FAILED_WORDS =
  "The front door couldn't be loaded. Check your connection and try again.";

/**
 * Loads the visits' cards on demand, a chunk of their own, as the player
 * first nears a visit: at the house card, a tap from the front door; at
 * the front door; or with a visit in play, whose cards show as it arrives
 * and as it is done. They are made once, and show as the game asks.
 *
 * While they load at the front door, Esc, or another key or a press
 * outside the bar, goes back where the player came from, as Close would
 * (`goBackWhileLoading()`); the load goes on. A load that fails at the front door is said, and the player
 * goes back; the next place they near a visit from tries again.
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
  let loading = false;

  const atFrontDoor = (): boolean => game.game().place.kind === "frontDoor";

  const open = async (): Promise<void> => {
    loading = true;
    made = await load();
    loading = false;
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
      if (!loading) void open();
    });
  });
}
