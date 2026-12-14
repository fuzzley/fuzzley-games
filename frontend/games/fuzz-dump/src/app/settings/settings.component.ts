import { Component, inject, input, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ChoiceListComponent, type ChoiceOption } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import { GameService } from "../play/game.service";
import { SettingsService, TOUCH_WAYS, type TouchWay } from "./settings.service";
import { TOUCH_NAMES } from "./touch_names";

/** What the drawer says under each way to play by touch. */
const TOUCH_DETAILS: Readonly<Record<TouchWay, string>> = {
  swipe: "Drag anywhere on the board to move the clump.",
  tap: "Tap a column to send the clump there. Tap a column it's in to drop it.",
  buttons: "Every move has a touch button, so you never need to drag.",
};

/** Each way to play by touch, as the drawer offers it. */
const TOUCH_CHOICES: readonly ChoiceOption<TouchWay>[] = TOUCH_WAYS.map(
  (id) => ({ id, name: TOUCH_NAMES[id], detail: TOUCH_DETAILS[id] }),
);

/**
 * Shows the settings in a drawer (`<fz-settings-drawer>`): the sound, Less
 * motion, the palette, Relaxed, the way to play by touch and Flick to drop,
 * each taken at once and kept for the next visit.
 */
@Component({
  selector: "app-settings",
  imports: [
    BugReportLoaderComponent,
    ChoiceListComponent,
    LessMotionSettingComponent,
    SettingsDrawerComponent,
    ThemePickerComponent,
  ],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  private readonly store = inject(SettingsService);
  private readonly game = inject(GameService);

  protected readonly settings = this.store.settings;

  protected readonly lessMotion = this.store.lessMotion;

  protected readonly touchWays = TOUCH_CHOICES;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close. */
  readonly closed = output();

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.store.update({ lessMotion });
  }

  /**
   * Turns Relaxed on or off, as its checkbox says, asking first where it
   * turns on during a game, and checks the box as Relaxed then stands, so
   * a Cancel clears it.
   */
  protected async setRelaxed(box: HTMLInputElement): Promise<void> {
    await this.store.setRelaxed(box.checked, this.game.inProgress());
    box.checked = this.settings().relaxed;
  }

  /** Sets the way to play by touch. */
  protected chooseTouch(touch: TouchWay): void {
    this.store.update({ touch });
  }

  /** Turns Flick to drop on or off, as its checkbox says. */
  protected setFlickToDrop(flickToDrop: boolean): void {
    this.store.update({ flickToDrop });
  }
}
