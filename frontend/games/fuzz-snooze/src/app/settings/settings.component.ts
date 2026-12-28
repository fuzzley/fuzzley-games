import { Component, inject, input, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ChoiceListComponent } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import type { Speed } from "../../rules/speed";
import type { DragSpeed, TouchWay } from "../../view/input/touch";
import { GameService } from "../play/game.service";
import { DRAG_SPEED_CHOICES, SPEED_CHOICES, TOUCH_CHOICES } from "./choices";
import { type Settings, SettingsService } from "./settings.service";

/**
 * Shows the settings in a drawer: the sound, the speed, how you slide and
 * spark, Less motion and the palette, each kept for the next visit.
 *
 * Another speed starts a new game, once the player agrees to lose one under
 * way. The rest are taken at once.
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

  protected readonly speeds = SPEED_CHOICES;

  protected readonly ways = TOUCH_CHOICES;

  protected readonly dragSpeeds = DRAG_SPEED_CHOICES;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close. */
  readonly closed = output();

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.change({ sound });
  }

  /** Starts a game at another speed, asking first if one is under way. */
  protected chooseSpeed(speed: Speed): void {
    this.game.cue("button");
    if (speed !== this.settings().speed) void this.game.changeSpeed(speed);
  }

  /** Sets the way to slide by touch. */
  protected chooseWay(way: TouchWay): void {
    this.change({ way });
  }

  /** Has sparks fly on their own or not, as its checkbox says. */
  protected setAlwaysSpark(alwaysSpark: boolean): void {
    this.change({ alwaysSpark });
  }

  /** Sets how far a drag slides you. */
  protected chooseDragSpeed(dragSpeed: DragSpeed): void {
    this.change({ dragSpeed });
  }

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.change({ lessMotion });
  }

  /** Changes some of the settings, with a button's sound. */
  private change(change: Partial<Settings>): void {
    this.store.update(change);
    this.game.cue("button");
  }
}
