import {
  type Signal,
  type ViewContainerRef,
  inject,
  inputBinding,
  outputBinding,
  signal,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { onDemand } from "@fz/ui/on_demand";
import { goBackWhileLoading } from "../bar/back_while_loading";
import { LOAD_LOOKS } from "./load_looks";

/** What the announcer says where Looks couldn't be loaded. */
export const LOOKS_FAILED_WORDS =
  "Looks couldn't be loaded. Check your connection and try again.";

/** Describes Looks' opening, as the page binds it to the top panel. */
export interface LooksOpening {
  /** Whether Looks is loading after a press, to open once it arrives, which shows the panel's Looks busy. */
  readonly loading: Signal<boolean>;
  /** Opens Looks, as the top panel asks, loading it the first time. */
  readonly ask: () => Promise<void>;
}

/**
 * Returns Looks' opening, as the top panel asks: loaded on demand the
 * first time, a chunk of its own, and made once, after which it opens and
 * closes as the player asks.
 *
 * While it loads, Esc, or another key or a press outside the panel, drops
 * the opening, so Looks never opens over what the player went on to; the
 * load goes on, for the next ask. A load that fails is said, unless
 * dropped, and tried again at the next ask.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function looksOpening(
  host: () => ViewContainerRef,
  panel: () => HTMLElement,
): LooksOpening {
  const announcer = inject(AnnouncerService);
  const open = signal(false);
  const loading = signal(false);
  const load = onDemand(inject(LOAD_LOOKS), host, [
    inputBinding("open", open),
    outputBinding("closed", () => {
      open.set(false);
    }),
  ]);

  goBackWhileLoading(panel, () => {
    if (!loading()) return;
    loading.set(false);
    open.set(false);
  });

  return {
    loading: loading.asReadonly(),
    ask: async () => {
      open.set(true);
      loading.set(true);
      const made = await load();
      // Dropped meanwhile, the opening is no longer the player's to hear of.
      if (!loading()) return;
      loading.set(false);
      if (made) return;
      open.set(false);
      announcer.say(LOOKS_FAILED_WORDS);
    },
  };
}
