import { Component, inject } from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { BarComponent } from "./bar/bar.component";
import { FeltClothDirective } from "./panel/felt_cloth.directive";
import { PanelComponent } from "./panel/panel.component";
import { SavedGameService } from "./play/saved_game.service";
import { SettingsService } from "./play/settings.service";
import { StagePaletteService } from "./play/stage_palette.service";
import { StageComponent } from "./stage/stage.component";

/**
 * Shows the game: the top panel and the stage on the cloth of the page,
 * sewn in the thread of the fuzzball's dye, and the bar with Liana's mark
 * and the game's name, beside what the page holds from the start, the live
 * region that says what happens, the question asked before something is
 * lost, and the Report a bug dialog.
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
    FeltClothDirective,
    PanelComponent,
    StageComponent,
  ],
  host: {
    "[class.compact]": "viewport.isCompact()",
    "[attr.data-bar]": "viewport.barPlacement()",
    "[style.--thread]": "felt()?.thread",
    "[style.--thread-felt]": "felt()?.threadFelt",
    "[style.--thread-tint]": "felt()?.threadTint",
    "[style.--padded]": "felt()?.padded",
    "[style.--padded-main]": "felt()?.paddedMain",
    "[style.--weave]": "felt()?.weave",
  },
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent {
  protected readonly viewport = inject(GameViewportService);
  protected readonly settings = inject(SettingsService);

  /** The colors the felt is sewn and padded in, the thread following the fuzzball's dye, or null while the view's parts load. */
  protected readonly felt = inject(StagePaletteService).felt;

  constructor() {
    // The saved game takes the game kept up as it is made, so it is made
    // as the page starts, before anything asks for the game.
    inject(SavedGameService);
  }

  /** Turns the sound on or off. */
  protected toggleSound(): void {
    this.settings.update({ sound: !this.settings.sound() });
  }
}
