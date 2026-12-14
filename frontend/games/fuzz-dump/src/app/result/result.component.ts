import { Component, computed, input, output } from "@angular/core";
import { formatPoints } from "@fz/core/format";
import { type ResultFigure, ResultDialogComponent } from "@fz/game-ui/result";
import type { IconName } from "@fz/ui/icon";
import { GAME_OVER } from "../../rules/run/describe";

/** Describes an ended game as its card shows it. */
export interface GameEnd {
  readonly score: number;
  readonly rows: number;
  readonly level: number;
  /** The best score, this game's among them. */
  readonly best: number;
  /** Whether this game set the best. */
  readonly newBest: boolean;
}

/**
 * Shows an ended game's card over the board: "Game over", or "New best"
 * with a trophy, the score, the rows, the level and the best, and New game,
 * which Enter presses too.
 *
 * It has no other way out, so the board is never left without a game.
 */
@Component({
  selector: "app-result",
  imports: [ResultDialogComponent],
  templateUrl: "./result.component.html",
})
export class ResultComponent {
  /** Whether the card shows. */
  readonly open = input.required<boolean>();

  /** The ended game. */
  readonly end = input.required<GameEnd>();

  /** Emitted when the player asks for a new game. */
  readonly newGame = output();

  protected readonly title = computed(() =>
    this.end().newBest ? "New best" : GAME_OVER,
  );

  protected readonly icon = computed<IconName | null>(() =>
    this.end().newBest ? "trophy" : null,
  );

  protected readonly figures = computed<readonly ResultFigure[]>(() => {
    const { score, rows, level, best } = this.end();
    return [
      { term: "Score", value: formatPoints(score) },
      { term: "Rows", value: formatPoints(rows) },
      { term: "Level", value: String(level) },
      { term: "Best", value: formatPoints(best) },
    ];
  });

  /**
   * The card's figures as a screen reader hears them: "Score 12,400. 86
   * rows, level 9. Best 14,150.", the best left out where it is this game's
   * score, as the title says.
   */
  protected readonly description = computed(() => {
    const { score, rows, level, best, newBest } = this.end();
    const cleared = `${formatPoints(rows)} ${rows === 1 ? "row" : "rows"}`;
    const played = `Score ${formatPoints(score)}. ${cleared}, level ${String(level)}.`;
    return newBest ? played : `${played} Best ${formatPoints(best)}.`;
  });
}
