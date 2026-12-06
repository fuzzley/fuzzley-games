import {
  Component,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { refocusWhenUncovered } from "@fz/game-ui/play_room";
import { StopwatchService } from "@fz/game-ui/stopwatch";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { DialogService } from "@fz/ui/dialog";
import type { Field } from "../rules/field";
import { BarComponent } from "./bar/bar.component";
import { BoardComponent } from "./board/board.component";
import { StageScrollDirective } from "./bug_report/stage_scroll";
import { HelpComponent } from "./help/help.component";
import { GameService } from "./play/game.service";
import { ResultComponent } from "./result/result.component";
import { SettingsComponent } from "./settings/settings.component";

/**
 * Shows the game: the bar, the board in the room the bar leaves it, the live
 * region that says what each move did, and the dialogs.
 *
 * The board takes the focus as each game begins, as the page loads or after
 * a new deal, and whenever the last dialog over it closes, so the keyboard
 * plays at once. The clock stops while any dialog is open.
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    BoardComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
    HelpComponent,
    ResultComponent,
    SettingsComponent,
    StageScrollDirective,
  ],
  host: {
    "[class.compact]": "viewport.isCompact()",
    "[attr.data-bar]": "viewport.barPlacement()",
  },
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent {
  protected readonly viewport = inject(GameViewportService);
  private readonly game = inject(GameService);
  private readonly dialogs = inject(DialogService);
  private readonly stopwatch = inject(StopwatchService);
  private readonly board = viewChild.required(BoardComponent);

  protected readonly settingsOpen = signal(false);
  protected readonly helpOpen = signal(false);

  /**
   * Counts each game begun since the page loaded, each new deal, restart or
   * game taken up adding one, for the board to take the focus after.
   */
  private readonly deals = linkedSignal<Field, number>({
    source: this.game.field,
    computation: (_field, previous) => {
      const count = previous?.value ?? 0;
      return untracked(() => this.game.lastMove()) === null ? count + 1 : count;
    },
  });

  constructor() {
    effect(() => {
      const shouldRun = this.game.inProgress() && !this.dialogs.anyOpen();
      // Read `stopwatch.running()` tracked so a game resumed or loaded behind
      // an open dialog, where `GameService` starts the clock without changing
      // `inProgress` or `anyOpen`, is caught and stopped here.
      if (shouldRun && !this.stopwatch.running()) {
        this.stopwatch.start();
      } else if (!shouldRun && this.stopwatch.running()) {
        this.stopwatch.stop();
      }
    });
    refocusWhenUncovered(this.board, this.deals);
  }
}
