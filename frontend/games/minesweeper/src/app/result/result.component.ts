import { Component, computed, inject } from "@angular/core";
import { ResultDialogComponent, type ResultFigure } from "@fz/game-ui/result";
import { formatClock } from "@fz/game-ui/stopwatch";
import type { IconName } from "@fz/ui/icon";
import { difficultyName } from "../../rules/difficulty";
import { clearedShare, minesFound } from "../../rules/field";
import { GameService } from "../play/game.service";
import { StatsService } from "../stats/stats.service";

/**
 * Shows how a game ended, over the board: on a win the time, the lives left
 * and the games won, and on a loss how much of the field was cleared.
 *
 * Closing it leaves the finished board to look at; New game deals another.
 */
@Component({
  selector: "app-result",
  imports: [ResultDialogComponent],
  templateUrl: "./result.component.html",
  styleUrl: "./result.component.scss",
})
export class ResultComponent {
  protected readonly game = inject(GameService);
  private readonly stats = inject(StatsService);

  protected readonly won = computed(() => this.game.field().outcome === "won");

  protected readonly title = computed(() =>
    this.won() ? "Field cleared!" : "Out of lives",
  );

  protected readonly icon = computed<IconName>(() =>
    this.won() ? "trophy" : "mine",
  );

  protected readonly badges = computed<readonly string[]>(() =>
    this.won() && this.game.newBest() ? ["New best time"] : [],
  );

  /** The line under the title: the field won, or how much of it was cleared. */
  protected readonly subtitle = computed(() => {
    const field = this.game.field();
    if (!this.won()) {
      const share = Math.floor(clearedShare(field) * 100);
      return `You cleared ${share}% of the field.`;
    }
    const { rows, cols, mines } = field.size;
    const name = difficultyName(this.game.difficulty());
    return `${name} · ${rows} × ${cols} · ${mines} mines`;
  });

  protected readonly figures = computed<readonly ResultFigure[]>(() => {
    const field = this.game.field();
    const { played, won, best } = this.stats.stats()[this.game.difficulty()];
    const time = { term: "Time", value: formatClock(this.game.seconds()) };
    const games = { term: "Won", value: `${won} of ${played}` };
    if (this.won()) {
      return [
        time,
        { term: "Lives left", value: `${field.livesLeft} of ${field.lives}` },
        games,
      ];
    }
    return [
      time,
      {
        term: "Mines found",
        value: `${minesFound(field)} of ${field.size.mines}`,
      },
      best === null ? games : { term: "Best", value: formatClock(best) },
    ];
  });

  /** Deals a new game. */
  protected newGame(): void {
    void this.game.newGame();
  }

  /** Starts the same field again. */
  protected playAgain(): void {
    void this.game.restart();
  }
}
