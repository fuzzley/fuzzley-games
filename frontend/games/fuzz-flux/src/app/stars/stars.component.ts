import { Component, computed, input } from "@angular/core";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { MOST_STARS } from "../../rules/run/stars";

/** Describes one of a level's stars as the row shows it. */
interface ShownStar {
  readonly lit: boolean;
  readonly icon: IconName;
}

/**
 * Shows a level's stars in a row, each of the most a level earns, so many
 * of them lit: pictures alone, so the words beside the row say what they
 * show. Each is as large as `--fz-icon-size` asks, `--stars-gap` apart.
 */
@Component({
  selector: "app-stars",
  imports: [IconComponent],
  templateUrl: "./stars.component.html",
  styleUrl: "./stars.component.scss",
})
export class StarsComponent {
  /** How many of the stars are lit, from the first. */
  readonly lit = input.required<number>();

  /** Each star, in order. */
  protected readonly stars = computed((): readonly ShownStar[] =>
    Array.from({ length: MOST_STARS }, (_, star) => {
      const lit = star < this.lit();
      return { lit, icon: lit ? "star" : "star-outline" };
    }),
  );
}
