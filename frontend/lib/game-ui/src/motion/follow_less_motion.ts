import { DOCUMENT, DestroyRef, effect, inject } from "@angular/core";

/**
 * The attribute the page's root wears while a game's Less motion is on,
 * under which `@fz/game-ui/global` collapses the stylesheets' motion.
 */
export const LESS_MOTION_ATTRIBUTE = "data-fz-less-motion";

/**
 * Has the page's stylesheets keep to a game's Less motion, as they keep to
 * the system's wish for less motion: the root wears `data-fz-less-motion`
 * while it is on, until the caller's component ends.
 *
 * Must be called in an injection context: the app's component, whose end
 * takes the attribute away.
 */
export function followLessMotion(lessMotion: () => boolean): void {
  const root = inject(DOCUMENT).documentElement;
  effect(() => {
    root.toggleAttribute(LESS_MOTION_ATTRIBUTE, lessMotion());
  });
  inject(DestroyRef).onDestroy(() => {
    root.removeAttribute(LESS_MOTION_ATTRIBUTE);
  });
}
