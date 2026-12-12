import { Component, computed, inject } from "@angular/core";
import { ResultDialogComponent, type ResultFigure } from "@fz/game-ui/result";
import { GameMetricsService } from "../../service/game_metrics.service";
import { GameLifecycleService } from "../../service/game_lifecycle.service";
import { GameBrowserService } from "../../service/game_browser.service";

/**
 * Shows the final score, time and moves once the game is won, with
 * buttons to deal a new game or to choose another game.
 *
 * Not dismissible, since a finished board has nothing to go back to.
 */
@Component({
  selector: "app-victory-overlay",
  imports: [ResultDialogComponent],
  templateUrl: "./victory_overlay.component.html",
})
export class VictoryOverlayComponent {
  protected readonly metrics = inject(GameMetricsService);
  protected readonly browser = inject(GameBrowserService);
  private readonly lifecycle = inject(GameLifecycleService);

  protected readonly figures = computed<readonly ResultFigure[]>(() => [
    { term: "Score", value: String(this.metrics.score()) },
    { term: "Time", value: this.metrics.timerText() },
    { term: "Moves", value: String(this.metrics.moves()) },
  ]);

  /** Deals a new game without asking: a finished board has nothing to lose. */
  protected playAgain(): void {
    void this.lifecycle.startNewGame();
  }
}
