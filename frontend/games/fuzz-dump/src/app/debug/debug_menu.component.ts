import { Component, computed, inject, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import {
  DebugTuningComponent,
  type ShownSlider,
  type SliderMove,
} from "@fz/game-ui/debug_menu";
import type { TunedNumbers } from "../../view/debug/tuned_numbers";
import {
  TUNING_SLIDERS,
  formatTuning,
  tuningLines,
} from "../../view/debug/tuning_menu";
import { TuningService } from "./tuning.service";

/**
 * Shows Fuzz Dump's debug menu, `<fz-debug-tuning>`, below the settings: a
 * slider for each number the game plays by, with the lines of the pinned
 * records they would replace, which Copy the numbers copies, and last, the
 * field that loads a bug report's state.
 *
 * What it tunes, it hands `TuningService`. The settings drawer loads it
 * only where it is offered, so a page that doesn't offer it never loads
 * the sliders.
 */
@Component({
  selector: "app-debug-menu",
  imports: [BugReportLoaderComponent, DebugTuningComponent],
  templateUrl: "./debug_menu.component.html",
  styleUrl: "./debug_menu.component.scss",
})
export class DebugMenuComponent {
  private readonly tuning = inject(TuningService).tuning;

  /** Emitted once the menu has put a reported state in play, so the drawer can put itself away. */
  readonly played = output();

  /** The sliders, each at the number in use, read in its unit. */
  protected readonly sliders = computed(
    (): readonly ShownSlider<keyof TunedNumbers>[] => {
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
  protected tune({ id, value }: SliderMove<keyof TunedNumbers>): void {
    this.tuning.tune(id, value);
  }

  /** Puts every number back to the design's own. */
  protected resetNumbers(): void {
    this.tuning.reset();
  }
}
