import { Component, inject, signal, viewChild } from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { PlayRoomDirective, refocusWhenUncovered } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { BarComponent } from "./bar/bar.component";
import { WaitingComponent } from "./bar/waiting.component";
import { BoardComponent } from "./board/board.component";
import { GameService } from "./play/game.service";
import { SettingsComponent } from "./settings/settings.component";

/**
 * Shows the game: the bar, the board in the room the bar leaves it, with
 * the room for Pocket and Shake under it, or beside it on a short screen on
 * its side, and Waiting there where the bar has no room for it, the live
 * region that says what happens, and the dialogs.
 *
 * The board takes the focus as a game begins, as the page loads or after a
 * new game, and whenever the last dialog over it closes, so the keys play at
 * once. The game pauses whenever the player looks away from the room
 * (`[fzPlayRoom]`).
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    BoardComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
    PlayRoomDirective,
    SettingsComponent,
    WaitingComponent,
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
  private readonly board = viewChild.required(BoardComponent);

  protected readonly settingsOpen = signal(false);

  /**
   * Whether How to play is open, as the bar and Start's card ask.
   *
   * Stand-in (U4): nothing shows How to play yet, so it opens nothing.
   */
  protected readonly helpOpen = signal(false);

  constructor() {
    refocusWhenUncovered(this.board, this.game.runs);
  }
}
