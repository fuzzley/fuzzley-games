import { Component, computed, inject, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import {
  DebugTuningComponent,
  type ShownSlider,
  type SliderMove,
} from "@fz/game-ui/debug_menu";
import {
  TUNING_SLIDERS,
  formatTuning,
  tuningLines,
} from "../../view/debug/tuning_menu";
import { FEEL, type FeelTuning } from "../../view/moment/feel";
import { DebugService } from "./debug.service";

/**
 * Shows Liana's House of Loom's debug menu, `<fz-debug-tuning>`, below the
 * settings: a slider for each number of the feel, with the lines of `FEEL`
 * they would replace, which Copy the numbers copies; Own everything, which
 * opens every tile; and last, the field that loads a bug report's state.
 *
 * What it sets, it hands `DebugService`, making the feel's tuning there at
 * the design's own as it is first made. The settings drawer loads it only
 * where it is offered, so a page that doesn't offer it never loads the
 * sliders or the feel's numbers.
 */
@Component({
  selector: "app-debug-menu",
  imports: [BugReportLoaderComponent, DebugTuningComponent],
  templateUrl: "./debug_menu.component.html",
  styleUrl: "./debug_menu.component.scss",
})
export class DebugMenuComponent {
  private readonly debug = inject(DebugService);
  private readonly tuning = this.debug.tuningFrom(FEEL);

  /** Emitted once the menu has put a reported game in play, so the drawer can put itself away. */
  readonly played = output();

  /** Whether everything is owned, as Own everything says. */
  protected readonly ownsEverything = this.debug.ownsEverything;

  /** The sliders, each at the number in use, read in its unit. */
  protected readonly sliders = computed(
    (): readonly ShownSlider<keyof FeelTuning>[] => {
      const tuned = this.tuning.tuning();
      return TUNING_SLIDERS.map((slider) => ({
        ...slider,
        value: tuned[slider.id],
        valueText: formatTuning(slider.id, tuned[slider.id]),
      }));
    },
  );

  /** The numbers in use as the lines they would replace. */
  protected readonly lines = computed(() => tuningLines(this.tuning.tuning()));

  /** Tunes a number, as its slider says. */
  protected tune({ id, value }: SliderMove<keyof FeelTuning>): void {
    this.tuning.tune(id, value);
  }

  /** Puts every number back to the design's own. */
  protected resetNumbers(): void {
    this.tuning.reset();
  }

  /** Owns everything, or only what the player was given, as Own everything says. */
  protected setOwnsEverything(on: boolean): void {
    this.debug.ownEverything(on);
  }
}
