import {
  DestroyRef,
  type Signal,
  type ViewContainerRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { onDemand } from "@fz/ui/on_demand";
import { GameService } from "../play/game.service";
import { LOAD_HOUSE_CARD } from "./load_house_card";

/** What the announcer says where the house card couldn't be loaded. */
export const HOUSE_FAILED_WORDS =
  "The house couldn't be loaded. Check your connection and try again.";

/**
 * Returns whether the house card is loading, as the player first comes to
 * it, from House or a game taken up there: loaded on demand, a chunk of its
 * own, and made once, after which it opens and closes as the player comes
 * and goes. A load that fails is said, and the player goes back where the
 * card was opened, keeping Liana's news for it; the next House tries again.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function houseOpening(host: () => ViewContainerRef): Signal<boolean> {
  const game = inject(GameService);
  const announcer = inject(AnnouncerService);
  const destroyRef = inject(DestroyRef);
  const load = onDemand(inject(LOAD_HOUSE_CARD), host, []);
  const loading = signal(false);
  let made = false;

  const open = async (): Promise<void> => {
    loading.set(true);
    made = await load();
    loading.set(false);
    if (made || destroyRef.destroyed) return;
    announcer.say(HOUSE_FAILED_WORDS);
    game.play({ kind: "unshown" });
  };

  const atCard = computed(() => game.game().place.kind === "houseCard");
  effect(() => {
    if (!atCard() || made) return;
    untracked(() => {
      void open();
    });
  });
  return loading.asReadonly();
}
