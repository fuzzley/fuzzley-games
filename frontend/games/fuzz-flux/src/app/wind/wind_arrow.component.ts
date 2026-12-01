import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import type { Wind } from "../../rules/board/board";
import { SettingsService } from "../settings/settings.service";

/** How far the arrow, which points down, turns to point the way each wind blows, in degrees clockwise. */
const WIND_TURNS: Readonly<Record<Wind, number>> = {
  down: 0,
  right: -90,
  up: 180,
  left: 90,
};

/** Returns a turn in degrees the short way round: a half turn either way at the most. */
function shortWay(degrees: number): number {
  return (((degrees % 360) + 540) % 360) - 180;
}

/**
 * Shows the way the wind blows: an arrow with a line of wind either side
 * of it, which drift the way it points unless Less motion is on. It is as
 * large as `--wind-size` asks.
 *
 * A picture alone, so the words beside it say the way.
 */
@Component({
  selector: "app-wind-arrow",
  imports: [IconComponent],
  templateUrl: "./wind_arrow.component.html",
  styleUrl: "./wind_arrow.component.scss",
  host: {
    "[style.rotate.deg]": "turn()",
    "[class.drifting]": "drifting()",
  },
})
export class WindArrowComponent {
  private readonly settings = inject(SettingsService);

  /** The way the wind blows. */
  readonly blows = input.required<Wind>();

  /**
   * How far the arrow is turned, in degrees clockwise: from where it last
   * pointed, the short way round to the way the wind blows, so a wind that
   * turns a quarter turns it a quarter, as the sketch turns it, never
   * three.
   */
  protected readonly turn = linkedSignal<Wind, number>({
    source: this.blows,
    computation: (blows, previous) => {
      const from = previous?.value ?? 0;
      return from + shortWay(WIND_TURNS[blows] - from);
    },
  });

  /** Whether the lines of wind drift. */
  protected readonly drifting = computed(() => !this.settings.lessMotion());
}
