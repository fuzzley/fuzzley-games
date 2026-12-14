import { Component, computed, input, output } from "@angular/core";
import { KeepKeysDirective } from "@fz/phaser/canvas";
import type { BoardCard } from "../play/game.service";

/**
 * Shows the card over the board: Start's, with Play and How to play;
 * Paused, with Resume and New game; or the count back into play, 3, 2, 1
 * (C13), each number popping in, or changing in place with the system's
 * reduced motion.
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

  /** Emitted when the player presses Play. */
  readonly playGame = output();

  /** Emitted when the player asks how to play. */
  readonly openHelp = output();

  /** Emitted when the player presses Resume. */
  readonly resumeGame = output();

  /** Emitted when the player presses New game. */
  readonly newGame = output();

  /**
   * The number the count shows, alone in a list, so each new number is a
   * new element, which pops in afresh; empty while the card doesn't count.
   */
  protected readonly counted = computed<readonly number[]>(() => {
    const card = this.card();
    return card.what === "counting" ? [card.count] : [];
  });
}
