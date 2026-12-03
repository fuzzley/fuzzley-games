import {
  type ViewContainerRef,
  computed,
  effect,
  inject,
  untracked,
} from "@angular/core";
import { onDemand } from "@fz/ui/on_demand";
import { GameService } from "../play/game.service";
import { LOAD_WELCOME } from "./load_welcome";

/**
 * Loads Liana's welcome, a chunk of its own, the first time a game's
 * welcome waits on the player: as a new player's page loads, or as Clear
 * history begins a new game. The welcome is made once, and shows itself
 * whenever its game waits on it.
 *
 * A load that fails leaves the game to play without it, its welcome still
 * waiting, and is tried again the next time a game's welcome comes to wait,
 * as the page next loads.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function welcomeOpening(host: () => ViewContainerRef): void {
  const game = inject(GameService);
  const load = onDemand(inject(LOAD_WELCOME), host, []);
  let made = false;

  const waiting = computed(() => !game.game().welcomed);
  effect(() => {
    if (!waiting() || made) return;
    untracked(() => {
      void load().then((loaded) => {
        made = loaded;
      });
    });
  });
}
