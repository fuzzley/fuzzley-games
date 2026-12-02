import { Component, inject } from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { SavedGameService } from "./play/saved_game.service";

/**
 * Shows the game: for now its name, on the stage the bar will leave it,
 * beside what the page holds from the start, the live region that says what
 * happens, the question asked before something is lost, and the Report a
 * bug dialog.
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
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

  constructor() {
    // The saved game takes the game kept up as it is made, so it is made
    // as the page starts, before anything asks for the game.
    inject(SavedGameService);
  }
}
