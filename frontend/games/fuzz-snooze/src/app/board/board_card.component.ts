import { Component, input, output } from "@angular/core";
import { KeepKeysDirective } from "@fz/phaser/canvas";

/** Names a card the game shows over the sky: the one it starts from, or Paused. */
export type BoardCard = "start" | "paused";

/**
 * Shows the card over the sky: the one the game starts from, with Play and
 * How to play, or Paused, with Resume and New game.
 *
 * Its buttons take their keys themselves (`fzKeepKeys`), so the board's
 * scene never hears a press meant for one.
 */
@Component({
  selector: "app-board-card",
  imports: [KeepKeysDirective],
  templateUrl: "./board_card.component.html",
  styleUrl: "./board_card.component.scss",
})
export class BoardCardComponent {
  /** The card to show. */
  readonly card = input.required<BoardCard>();

  /** Whether How to play is loading, which shows its button busy. */
  readonly helpLoading = input.required<boolean>();

  /** Emitted when the player presses Play. */
  readonly playGame = output();

  /** Emitted when the player presses How to play. */
  readonly openHelp = output();

  /** Emitted when the player presses Resume. */
  readonly resumeGame = output();

  /** Emitted when the player presses New game. */
  readonly newGame = output();
}
