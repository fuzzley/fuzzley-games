import { Component, inject, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import { DebugTuningComponent } from "@fz/game-ui/debug_menu";
import {
  TUNING_SLIDERS,
  formatTuning,
  tuningLines,
} from "../../view/debug/tuning_menu";
import { TuningService } from "./tuning.service";

/**
 * Shows the debug menu, `<fz-debug-tuning>`, below the settings: a slider for
 * each number the game plays by, with the lines of the pinned records they
 * would replace, which Copy the numbers copies; and, under the sliders, the
 * field that loads a bug report.
 *
 * What it tunes, it hands `TuningService`. It loads only where it is offered,
 * so a page that doesn't offer it never loads the sliders.
 */
@Component({
  selector: "app-debug-menu",
  imports: [BugReportLoaderComponent, DebugTuningComponent],
  templateUrl: "./debug_menu.component.html",
  styleUrl: "./debug_menu.component.scss",
})
export class DebugMenuComponent {
  protected readonly tuning = inject(TuningService).numbers;
  protected readonly sliders = TUNING_SLIDERS;
  protected readonly formatValue = formatTuning;
  protected readonly formatLines = tuningLines;

  /** Emitted once a report is loaded, so the drawer can put itself away. */
  readonly reportLoaded = output();
}
