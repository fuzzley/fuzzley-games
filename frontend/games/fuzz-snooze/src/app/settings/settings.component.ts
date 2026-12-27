import { Component, inject, input, output } from "@angular/core";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ThemePickerComponent } from "@fz/ui/theme";
import { SettingsService } from "./settings.service";

/** Shows the settings in a drawer: the sound and the palette, each taken at once. */
@Component({
  selector: "app-settings",
  imports: [
    BugReportLoaderComponent,
    SettingsDrawerComponent,
    ThemePickerComponent,
  ],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  private readonly store = inject(SettingsService);

  protected readonly settings = this.store.settings;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close. */
  readonly closed = output();

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }
}
