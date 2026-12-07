import {
  type Binding,
  DestroyRef,
  type Signal,
  type ViewContainerRef,
  afterNextRender,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { type ComponentLoad, onDemand } from "@fz/ui/on_demand";
import { DEBUG_MENU } from "./tokens";

/** What the announcer says when the debug menu couldn't be loaded. */
export const MENU_FAILED_WORDS =
  "The debug menu couldn't be loaded. Check your connection and open Settings again.";

/**
 * Loads a game's debug menu into its settings drawer on demand when
 * `DEBUG_MENU` offers it, and returns whether the menu is loading.
 *
 * The first load begins once the drawer is drawn; one that fails announces
 * `MENU_FAILED_WORDS` while `open` holds and retries the next time the drawer
 * opens. Must be called in an injection context: the settings component, whose
 * end it watches.
 */
export function onDemandDebugMenu(
  load: ComponentLoad,
  host: () => ViewContainerRef,
  open: Signal<boolean>,
  bindings: readonly Binding[] = [],
): Signal<boolean> {
  const loading = signal(false);
  if (!inject(DEBUG_MENU)) return loading.asReadonly();

  const announcer = inject(AnnouncerService);
  const destroyRef = inject(DestroyRef);
  const loadMenu = onDemand(load, host, bindings);
  let made = false;

  const showMenu = async (): Promise<void> => {
    if (made || loading()) return;
    loading.set(true);
    made = await loadMenu();
    if (destroyRef.destroyed) return;
    loading.set(false);
    if (!made && open()) announcer.say(MENU_FAILED_WORDS);
  };

  afterNextRender(() => {
    void showMenu();
  });
  // A menu that failed to load is tried again as the drawer opens.
  effect(() => {
    if (!open()) return;
    untracked(() => {
      void showMenu();
    });
  });

  return loading.asReadonly();
}
