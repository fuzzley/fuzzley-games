import { type Provider, inject } from "@angular/core";
import { GAME_HISTORY, type GameHistory } from "@fz/game-ui/history";
import { GameService } from "./game.service";

/**
 * Provides House of Loom's history, which the settings drawer's Clear
 * history empties: the whole game, the looks, the house and the stars, as
 * a new game begins with nothing kept.
 *
 * The house and the looks go with the stars, since the stars are what own
 * the gifts woven into them. Only the settings are kept.
 */
export function provideHouseOfLoomHistory(): Provider {
  return {
    provide: GAME_HISTORY,
    useFactory: (): GameHistory => {
      const game = inject(GameService);
      return {
        lost: "You'll start a new game and lose your looks, house and stars.",
        clear: () => {
          game.newGame();
        },
      };
    },
  };
}
