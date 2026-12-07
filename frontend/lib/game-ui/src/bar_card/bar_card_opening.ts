import {
  type Binding,
  DOCUMENT,
  DestroyRef,
  type Signal,
  type ViewContainerRef,
  inject,
  inputBinding,
  outputBinding,
  signal,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { type ComponentLoad, onDemand } from "@fz/ui/on_demand";
import { goBackWhileLoading } from "./back_while_loading";

/** Describes a card the bar opens: its chunk's load, optional extra bindings, and what the announcer says where it couldn't be loaded. */
export interface BarCard {
  /** Loads the card's component, which takes `open` and emits `closed`. */
  readonly load: ComponentLoad;
  /** What the announcer says where the card couldn't be loaded. */
  readonly failedWords: string;
  /**
   * Extra bindings handed to the loaded component beside `open` and `closed`,
   * given the card's readonly `open` signal for bindings derived from it.
   */
  readonly bindings?: (open: Signal<boolean>) => readonly Binding[];
}

/** Describes a card's opening from the bar, as the page binds it to the bar. */
export interface BarCardOpening {
  /** Whether the card is open, or opens once it has loaded. */
  readonly open: Signal<boolean>;
  /** Whether the card is loading after a press, to open once it arrives, which shows the bar's button busy. */
  readonly loading: Signal<boolean>;
  /** Opens the card, as the bar asks, loading it the first time. */
  readonly ask: () => Promise<void>;
  /** Drops the opening while the card loads, as another card is asked for, so the card never opens over it. */
  readonly drop: () => void;
}

/**
 * Returns the opening of a card the bar opens: loaded on demand as the bar
 * first asks, and dropped if the player leaves the bar while it loads, at
 * Esc, a key or a press outside the bar (`goBackWhileLoading()`), or the
 * focus moving out of it.
 *
 * A dropped opening still loads, for the next press, so the card never
 * opens over what the player went back to. A load that fails is said, unless
 * dropped, and tried again at the next press.
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function barCardOpening(
  card: BarCard,
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): BarCardOpening {
  const announcer = inject(AnnouncerService);
  const destroyRef = inject(DestroyRef);
  const open = signal(false);
  const isOpen = open.asReadonly();
  const loading = signal(false);
  let made = false;
  const load = onDemand(card.load, host, [
    inputBinding("open", isOpen),
    outputBinding("closed", () => {
      open.set(false);
    }),
    ...(card.bindings?.(isOpen) ?? []),
  ]);

  const drop = (): void => {
    if (!loading()) return;
    loading.set(false);
    open.set(false);
  };
  goBackWhileLoading(bar, drop);
  // Focus moving out of the bar, as another card the page opens takes it,
  // drops the opening too.
  const gone = new AbortController();
  destroyRef.onDestroy(() => {
    gone.abort();
  });
  inject(DOCUMENT).addEventListener(
    "focusin",
    ({ target }) => {
      if (!loading()) return;
      if (target instanceof Node && bar().contains(target)) return;
      drop();
    },
    { signal: gone.signal },
  );

  return {
    open: isOpen,
    loading: loading.asReadonly(),
    drop,
    ask: async () => {
      open.set(true);
      if (made) return;
      loading.set(true);
      made = await load();
      // Destroyed or dropped meanwhile: the opening is no longer the player's to hear of.
      if (destroyRef.destroyed || !loading()) return;
      loading.set(false);
      if (made) return;
      open.set(false);
      announcer.say(card.failedWords);
    },
  };
}
