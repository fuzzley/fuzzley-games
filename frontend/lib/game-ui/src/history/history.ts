import {
  InjectionToken,
  type Provider,
  type Type,
  inject,
} from "@angular/core";

/** Keeps part of what a player has done, such as their stats, which Clear history empties. */
export interface HistoryStore {
  /** Forgets what it keeps, here and in storage, as though nothing had been played. */
  clear(): void;
}

/** Says what a game's Clear history empties, and what it tells the player they lose. */
export interface GameHistory {
  /**
   * The sentence the question says the player loses in, to "you", such as
   * "You'll lose your best scores and stats."
   */
  readonly lost: string;
  /** Empties the history. */
  clear(): void;
}

/**
 * The game's history, which a game provides in its `main.ts`; where it is
 * provided, the settings drawer offers Clear history.
 */
export const GAME_HISTORY = new InjectionToken<GameHistory>("GAME_HISTORY");

/**
 * Provides a game's history as the stores that keep it, which Clear history
 * empties in the order given, so a store that reads another as it empties
 * comes after it.
 */
export function provideGameHistory(
  lost: string,
  ...stores: readonly Type<HistoryStore>[]
): Provider {
  return {
    provide: GAME_HISTORY,
    useFactory: (): GameHistory => {
      const kept = stores.map((store) => inject(store));
      return {
        lost,
        clear: () => {
          for (const store of kept) store.clear();
        },
      };
    },
  };
}
