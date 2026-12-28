import { Component, computed, input, output } from "@angular/core";
import { formatPoints } from "@fz/core/format";
import { type ResultFigure, ResultDialogComponent } from "@fz/game-ui/result";
import { GAME_OVER, endWords, landedWords } from "../../rules/run/describe";
import type { GameEnd } from "../play/game.service";

/**
 * Shows an ended game's card over the board: "Game over", or "New best!", the
 * wave a sleeper landed on, the score, and Try again, which Enter presses too.
 *
 * It takes the focus as it opens, which has a screen reader read it, so the
 * announcer says nothing of the end.
 *
 * It has no other way out, so the board is never left without a game.
 */
@Component({
  selector: "app-result",
  imports: [ResultDialogComponent],
  templateUrl: "./result.component.html",
  styleUrl: "./result.component.scss",
})
export class ResultComponent {
  /** Whether the card shows. */
  readonly open = input.required<boolean>();

  /** How the game ended. */
  readonly end = input.required<GameEnd>();

  /** Emitted when the player asks for another game. */
  readonly tryAgain = output();

  protected readonly title = computed(() =>
    this.end().newBest ? "New best!" : GAME_OVER,
  );

  protected readonly landed = computed(() => landedWords(this.end().wave));

  protected readonly figures = computed<readonly ResultFigure[]>(() => [
    { term: "Score", value: formatPoints(this.end().score) },
  ]);

  /** The card as a screen reader hears it under its title. */
  protected readonly description = computed(() => {
    const { wave, score } = this.end();
    return endWords(wave, score);
  });
}
