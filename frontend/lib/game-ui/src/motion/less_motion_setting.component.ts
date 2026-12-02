import { Component, input, output } from "@angular/core";

/** Tells one setting's ids apart from another's on the same page. */
let nextSetting = 0;

/**
 * Shows a game's Less motion setting, in its settings drawer: a box to
 * check, Less motion, under the setting's name, Motion, with the line the
 * game projects under it, saying in its own words what Less motion stops.
 *
 * It holds no setting: the game hands it whether Less motion is on, as
 * `lessMotionOf()` gives it, and hears each change through `changed`.
 */
@Component({
  selector: "fz-less-motion-setting",
  templateUrl: "./less_motion_setting.component.html",
  styleUrl: "./less_motion_setting.component.scss",
})
export class LessMotionSettingComponent {
  protected readonly boxId = `fz-less-motion-${String(nextSetting++)}`;
  protected readonly lineId = `${this.boxId}-line`;

  /** Whether Less motion is on, which checks the box. */
  readonly on = input.required<boolean>();

  /** Emits whether Less motion is on as the player checks or clears the box. */
  readonly changed = output<boolean>();
}
