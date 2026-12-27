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

  /** The best score so far, or null while there is none to show. */
  readonly best = input<number | null>(null);

  protected readonly readouts = computed<readonly Readout[]>(() => {
    const best = this.best();
    return [
      { label: "Score", value: formatPoints(this.score()) },
      { label: "Wave", value: String(this.wave()) },
      ...(best === null ? [] : [{ label: "Best", value: formatPoints(best) }]),
    ];
  });
}
