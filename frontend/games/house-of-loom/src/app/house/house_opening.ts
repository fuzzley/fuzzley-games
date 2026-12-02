import {
  DOCUMENT,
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
import { PASSING_KEYS } from "../help/help_opening";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { LOAD_HOUSE_CARD } from "./load_house_card";

/** What the announcer says where the house card couldn't be loaded. */
export const HOUSE_FAILED_WORDS =
  "The house couldn't be loaded. Check your connection and try again.";

/**
 * Returns whether the house card is loading, as the player first comes to
 * it, from House or a game taken up there.
 *
 * The card is loaded on demand, a chunk of its own, beside the house's
 * drawings its rooms' tiles show, and made once, after which it opens and
 * closes as the player comes and goes. While it loads, Esc, or another key
 * or a press outside the bar, goes back where the card was opened, as
 * Close would, so a slow connection never leaves the page refusing every
 * tap; the load goes on, for the next House. A load that fails is said,
 * and the player goes back, keeping Liana's news for the card, unless they
 * went back meanwhile; the next House tries again.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function houseOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): Signal<boolean> {
  const game = inject(GameService);
  const announcer = inject(AnnouncerService);
  const houseArt = inject(HouseArtService);
  const destroyRef = inject(DestroyRef);
  const load = onDemand(inject(LOAD_HOUSE_CARD), host, []);
  const loading = signal(false);
  let made = false;

  const open = async (): Promise<void> => {
    loading.set(true);
    houseArt.need();
    made = await load();
    // Gone back meanwhile, the player is no longer waiting on the card.
    if (!loading()) return;
    loading.set(false);
    if (made || destroyRef.destroyed) return;
    announcer.say(HOUSE_FAILED_WORDS);
    game.play({ kind: "unshown" });
  };

  const goBack = (): void => {
    if (!loading()) return;
    loading.set(false);
    game.play({ kind: "unshown" });
  };
  const goBackOutsideBar = ({ target }: Event): void => {
    if (target instanceof Node && bar().contains(target)) return;
    goBack();
  };

  const gone = new AbortController();
  destroyRef.onDestroy(() => {
    gone.abort();
  });
  const page = inject(DOCUMENT);
  // Heard on their way down, so the key or the press then plays where the
  // player went back to.
  page.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        goBack();
      } else if (!PASSING_KEYS.has(event.key)) {
        goBackOutsideBar(event);
      }
    },
    { capture: true, signal: gone.signal },
  );
  page.addEventListener("pointerdown", goBackOutsideBar, {
    capture: true,
    signal: gone.signal,
  });

  const atCard = computed(() => game.game().place.kind === "houseCard");
  effect(() => {
    if (!atCard() || made) return;
    untracked(() => {
      void open();
    });
  });
  return loading.asReadonly();
}
