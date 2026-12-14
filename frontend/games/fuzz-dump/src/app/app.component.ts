import { Component, computed, inject, signal, viewChild } from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { followLessMotion } from "@fz/game-ui/motion";
import { PlayRoomDirective, refocusWhenUncovered } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { BarComponent } from "./bar/bar.component";
import { BoardComponent } from "./board/board.component";
import { ControlsComponent } from "./controls/controls.component";
import { HelpComponent } from "./help/help.component";
import { GameService } from "./play/game.service";
import { type GameEnd, ResultComponent } from "./result/result.component";
import { SettingsComponent } from "./settings/settings.component";
import { SettingsService } from "./settings/settings.service";

/**
 * Shows the game: the bar, the board in the room the bar leaves it, the live
 * region that says what happens, and the dialogs.
 *
 * Under the board, or beside it on a short screen on its side, the deck
 * keeps room for Pocket and Shake, and holds Waiting where the bar has no
 * room for it. The dialogs are the settings, How to play, the ended game's
 * card, the one confirm dialog and the bug report.
 *
 * The board takes the focus as a game begins, as the page loads or after a
 * new game, and whenever the last dialog over it closes, so the keys play at
 * once. The game pauses whenever the player looks away from the room
 * (`[fzPlayRoom]`). The page's stylesheets keep to Less motion, as the
 * scene does (`followLessMotion()`).
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    BoardComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
    ControlsComponent,
    HelpComponent,
    PlayRoomDirective,
    ResultComponent,
    SettingsComponent,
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
  protected readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly board = viewChild.required(BoardComponent);

  protected readonly settingsOpen = signal(false);

  /** Whether How to play is open, as the bar and Start's card ask. */
  protected readonly helpOpen = signal(false);

  /**
   * Whether the ended game's card shows.
   *
   * Stand-in (U2): it opens as the game ends, not once the pile has nodded
   * off, which the game service will say.
   */
  protected readonly resultOpen = this.game.ended;

  /**
   * The ended game, as its card shows it.
   *
   * Stand-in (U2): the game service keeps no records yet, so the best is
   * this game's score, and never new.
   */
  protected readonly end = computed<GameEnd>(() => {
    const { score, rows, level } = this.game.shown();
    return { score, rows, level, best: score, newBest: false };
  });

  constructor() {
    refocusWhenUncovered(this.board, this.game.runs);
    followLessMotion(this.settings.lessMotion);
  }

  /** Starts a new game, from the ended game's card. */
  protected newGame(): void {
    void this.game.newGame();
  }
}
