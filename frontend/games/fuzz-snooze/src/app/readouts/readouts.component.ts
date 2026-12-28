import { Component, computed, input } from "@angular/core";
import { formatPoints } from "@fz/core/format";

/** Describes a figure of the game as it reads: its name, then its value. */
interface Readout {
  readonly label: string;
  readonly value: string;
}

/**
 * Shows the game's figures, the score, the wave and the best score so far, in
 * a row over the sky or down a column beside it, by the shape of the room it
 * is given.
 */
@Component({
  selector: "app-readouts",
  templateUrl: "./readouts.component.html",
  styleUrl: "./readouts.component.scss",
})
export class ReadoutsComponent {
  readonly score = input.required<number>();
  readonly wave = input.required<number>();

  /**
   * The best score kept, or null while there is none to show.
   *
   * The game's own takes it over once past it, a tuned or a reported game's
   * too, though the records never keep that.
   */
  readonly best = input.required<number | null>();

  protected readonly readouts = computed<readonly Readout[]>(() => {
    const best = this.best();
    const score = this.score();
    return [
      { label: "Score", value: formatPoints(score) },
      { label: "Wave", value: String(this.wave()) },
      ...(best === null
        ? []
        : [{ label: "Best", value: formatPoints(Math.max(best, score)) }]),
    ];
  });
}
