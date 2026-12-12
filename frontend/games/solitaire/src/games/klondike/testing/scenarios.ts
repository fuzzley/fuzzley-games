import { ALL_PLAYING_CARD_IDS } from "@/engine/core/card/deck";
import {
  type PlayingCard,
  playingCardInstanceId,
} from "@/engine/core/card/playing_card";
import type { KlondikeGame } from "@/games/klondike/klondike_game";
import { StandardScoringPolicy } from "@/games/klondike/scoring_policy";
import {
  emptyBoard,
  clearPile,
  relocate,
} from "../../../testing/game_scenarios";

/** Id of the only card left out of the foundations by {@link almostWon}. */
export const CLUB_KING_ID = "card-clubs-king";

/**
 * Forces a waste-to-stock recycle: empties the stock, places a single card in
 * the waste, and draws so the game recycles the waste back into the stock.
 */
export function forceWasteRecycle(game: KlondikeGame, card: PlayingCard): void {
  clearPile(game.stock);
  clearPile(game.waste);
  relocate(game, card.id, game.waste, card.faceUp);
  game.drawCardsFromStock();
}

/**
 * Places 51 of the 52 cards face-up on their suit foundations, leaving only the
 * King of Clubs out, so a single move can complete the game.
 *
 * The game must already be dealt, so the cards exist.
 */
export function almostWon(game: KlondikeGame): void {
  emptyBoard(game);
  for (const cardId of ALL_PLAYING_CARD_IDS) {
    const id = playingCardInstanceId(cardId);
    if (id === CLUB_KING_ID) {
      continue;
    }
    relocate(game, id, game.foundations[cardId.suit]);
  }
}

/**
 * Scores by the standard rules, but starts each deal at a given score, so a
 * penalty or a floor has a score to work on.
 */
export class StandardScoringFrom extends StandardScoringPolicy {
  constructor(private readonly startingScore: number) {
    super();
  }

  /** @inheritDoc */
  override initialScore(): number {
    return this.startingScore;
  }
}
