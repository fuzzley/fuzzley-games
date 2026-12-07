import { Component, computed, effect, inject, signal } from "@angular/core";
import { ResultDialogComponent, type ResultFigure } from "@fz/game-ui/result";
import { formatClock } from "@fz/game-ui/stopwatch";
import { GameViewportService } from "@fz/game-ui/viewport";
import { LEVELS, LEVEL_INFO, type Level } from "../../rules/difficulty";
import { count } from "@fz/core/format";
import { WAVE_MS } from "../board/board_view";
import { GameService } from "../play/game.service";
import { StatsService } from "../stats/stats.service";

/** Names a level the card offers a new game at. */
interface LevelChoice {
  readonly id: Level;
  readonly name: string;
}

/**
 * Shows a solved puzzle's result over the board: the level, the time, the
 * best time or the hints used, and the puzzles solved.
 *
 * It opens once the board's wave has run, at once where motion is
 * unwelcome. Closing it leaves the solved board to look at; New game deals
 * another at the same level, and the other levels' buttons one at theirs.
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
  private readonly viewport = inject(GameViewportService);

  /** Whether the card shows, which trails the game's word by the wave. */
  protected readonly open = signal(false);

  protected readonly level = computed(() => LEVEL_INFO[this.game.level()].name);

  protected readonly badges = computed<readonly string[]>(() =>
    this.game.newBest() ? ["New best time"] : [],
  );

  /** The levels besides the one just played, which a new game can be at. */
  protected readonly otherLevels = computed<readonly LevelChoice[]>(() =>
    LEVELS.filter((id) => id !== this.game.level()).map((id) => ({
      id,
      name: LEVEL_INFO[id].name,
    })),
  );

  protected readonly figures = computed<readonly ResultFigure[]>(() => {
    const level = this.game.level();
    const { hints } = this.game.grid();
    const { played, solved, best } = this.stats.stats()[level];
    return [
      { term: "Time", value: formatClock(this.game.seconds()) },
      hints > 0
        ? { term: "Hints", value: String(hints) }
        : { term: "Best", value: best === null ? "–" : formatClock(best) },
      { term: "Solved", value: `${solved} of ${played}` },
    ];
  });

  /**
   * Says why the puzzle set no best time: it was solved before, or with
   * hints.
   */
  protected readonly note = computed(() => {
    if (this.game.replay())
      return "You solved this one before, so it doesn't count again.";
    const { hints } = this.game.grid();
    return hints > 0
      ? `Solved with ${count(hints, "hint", "hints")}, so no best time.`
      : null;
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.game.resultOpen()) {
        this.open.set(false);
        return;
      }
      // The wave runs only where motion is welcome, as the board's styles say.
      const wave = this.viewport.allowsMotion() ? WAVE_MS : 0;
      const timer = setTimeout(() => {
        this.open.set(true);
      }, wave);
      onCleanup(() => {
        clearTimeout(timer);
      });
    });
  }

  /** Deals a new game. */
  protected newGame(): void {
    void this.game.newGame();
  }

  /** Deals a new game at another level, which the settings keep. */
  protected playLevel(level: Level): void {
    void this.game.changeLevel(level);
  }
}
