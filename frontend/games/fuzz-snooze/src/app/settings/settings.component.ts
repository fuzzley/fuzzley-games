import { Component, inject, input, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ChoiceListComponent } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import type { DragSpeed, TouchWay } from "../../view/input/touch";
import { DRAG_SPEED_CHOICES, TOUCH_CHOICES } from "./choices";
import { SettingsService } from "./settings.service";

/**
 * Shows the settings in a drawer: the sound, how you slide and spark, Less
 * motion and the palette, each taken at once and kept for the next visit.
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

  protected readonly settings = this.store.settings;

  protected readonly lessMotion = this.store.lessMotion;

  protected readonly ways = TOUCH_CHOICES;

  protected readonly dragSpeeds = DRAG_SPEED_CHOICES;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close. */
  readonly closed = output();

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }

  /** Sets the way to slide by touch. */
  protected chooseWay(way: TouchWay): void {
    this.store.update({ way });
  }

  /** Has sparks fly on their own or not, as its checkbox says. */
  protected setAlwaysSpark(alwaysSpark: boolean): void {
    this.store.update({ alwaysSpark });
  }

  /** Sets how far a drag slides you. */
  protected chooseDragSpeed(dragSpeed: DragSpeed): void {
    this.store.update({ dragSpeed });
  }

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.store.update({ lessMotion });
  }
}
