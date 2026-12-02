import {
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
import { onDemand } from "@fz/ui/on_demand";
import { LOAD_HELP } from "./load_help";

/** What the announcer says when How to play couldn't be loaded. */
export const HELP_FAILED_WORDS =
  "How to play couldn't be loaded. Check your connection and try again.";

/**
 * The keys that move along the page or only modify another, which leave How
 * to play's opening, and a card's while it loads, be wherever they are
 * pressed.
 */
export const PASSING_KEYS: ReadonlySet<string> = new Set([
  "Tab",
  "Shift",
  "Control",
  "Alt",
  "Meta",
]);

/**
 * Has Esc, or another key or a press outside the bar, go back while a card
 * loads, as Close would, so a slow connection never leaves the page
 * refusing every tap.
 *
 * `goBack` is called at each such key or press, and goes back only while
 * its card loads. Must be called in an injection context, whose end stops
 * the listening.
 */
export function goBackWhileLoading(
  bar: () => HTMLElement,
  goBack: () => void,
): void {
  const goBackOutsideBar = ({ target }: Event): void => {
    if (target instanceof Node && bar().contains(target)) return;
    goBack();
  };

  const gone = new AbortController();
  inject(DestroyRef).onDestroy(() => {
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
}

/** Describes How to play's opening, as the page binds it to the bar. */
export interface HelpOpening {
  /** Whether How to play is open, or opens once it has loaded. */
  readonly open: Signal<boolean>;
  /** Whether How to play is loading after a press, to open once it arrives, which shows the bar's button busy. */
  readonly loading: Signal<boolean>;
  /** Opens How to play, as the bar asks, loading it the first time. */
  readonly ask: () => Promise<void>;
}

/**
 * Returns How to play's opening: loaded on demand as the bar first asks,
 * and dropped if the player leaves the bar while it loads.
 *
 * A dropped opening still loads, for the next press, so How to play never
 * opens over what the player went back to. A load that fails is said, unless
 * dropped, and tried again at the next press.
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function helpOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): HelpOpening {
  const announcer = inject(AnnouncerService);
  const open = signal(false);
  const loading = signal(false);
  let made = false;
  const load = onDemand(inject(LOAD_HELP), host, [
    inputBinding("open", open),
    outputBinding("closed", () => {
      open.set(false);
    }),
  ]);

  const drop = (): void => {
    if (!loading()) return;
    loading.set(false);
    open.set(false);
  };
  // A press outside the bar moves no focus where a click doesn't focus a
  // button, as in Safari, nor does a key pressed after one.
  const dropOutsideBar = ({ target }: Event): void => {
    if (target instanceof Node && bar().contains(target)) return;
    drop();
  };

  const gone = new AbortController();
  inject(DestroyRef).onDestroy(() => {
    gone.abort();
  });
  const page = inject(DOCUMENT);
  // Heard on its way down, before a card's button keeps its keys from the
  // page.
  page.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        drop();
      } else if (!PASSING_KEYS.has(event.key)) {
        dropOutsideBar(event);
      }
    },
    { capture: true, signal: gone.signal },
  );
  page.addEventListener("focusin", dropOutsideBar, { signal: gone.signal });
  page.addEventListener("pointerdown", dropOutsideBar, {
    signal: gone.signal,
  });

  return {
    open: open.asReadonly(),
    loading: loading.asReadonly(),
    ask: async () => {
      open.set(true);
      if (made) return;
      loading.set(true);
      made = await load();
      // Dropped meanwhile, the opening is no longer the player's to hear of.
      if (!loading()) return;
      loading.set(false);
      if (made) return;
      open.set(false);
      announcer.say(HELP_FAILED_WORDS);
    },
  };
}
