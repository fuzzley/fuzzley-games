import { Component, inject, signal, viewChild } from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { followLessMotion } from "@fz/game-ui/motion";
import { PlayRoomDirective, refocusWhenUncovered } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { BarComponent } from "./bar/bar.component";
import { AroundSkyComponent } from "./board/around_sky.component";
import { BoardComponent } from "./board/board.component";
import { GameService } from "./play/game.service";
import { ResultComponent } from "./result/result.component";
import { SettingsComponent } from "./settings/settings.component";
import { SettingsService } from "./settings/settings.service";

/**
 * Shows the game: the bar, the board in the room the bar leaves it with what
 * stands around the sky, the live region that says what happens, the card
 * over an ended game, and the dialogs.
 *
 * The board takes the focus as a game begins, as the page loads or after a
 * new game, after the bar's Resume, and whenever the last dialog over it
 * closes, so the keys play at once. The game pauses whenever the player looks
 * away from the room it is played in (`[fzPlayRoom]`).
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    AroundSkyComponent,
    BarComponent,
    BoardComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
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
  private readonly store = inject(SettingsService);
  protected readonly settings = this.store.settings;
  private readonly board = viewChild.required(BoardComponent);

  protected readonly settingsOpen = signal(false);

  constructor() {
    followLessMotion(this.store.lessMotion);
    refocusWhenUncovered(this.board, this.game.runs);
  }

  /** Starts another game, as the ended one's card asks, its button's sound played. */
  protected tryAgain(): void {
    this.game.cue("button");
    void this.game.newGame();
  }
}
