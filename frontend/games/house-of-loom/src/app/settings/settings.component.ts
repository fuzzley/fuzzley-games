import {
  Component,
  ViewContainerRef,
  inject,
  input,
  output,
  outputBinding,
  viewChild,
} from "@angular/core";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { onDemandDebugMenu } from "@fz/game-ui/debug_menu";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { GameViewportService } from "@fz/game-ui/viewport";
import { ThemePickerComponent } from "@fz/ui/theme";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
import { SettingsService } from "../play/settings.service";

/**
 * Shows the settings in a drawer (`<fz-settings-drawer>`, which brings
 * Report a bug, Clear history and the build's line): Less motion, the
 * sound and the palette, each taken at once and kept for the next visit.
 * Beside the drawer stands the Report a bug dialog, which the drawer's
 * Report a bug opens, so the two load together, as Settings first opens
 * (`settingsOpening()`).
 *
 * Where `DEBUG_MENU` offers it, the debug menu (`<app-debug-menu>`) stands
 * below them, loaded once the drawer is first drawn (`onDemandDebugMenu()`),
 * so a page that doesn't offer it never loads it, saying it loads meanwhile;
 * one that fails to load the announcer says so, if the drawer is open, and
 * the drawer tries again as it next opens.
 */
@Component({
  selector: "app-settings",
  imports: [
    BugReportDialogComponent,
    LessMotionSettingComponent,
    SettingsDrawerComponent,
    ThemePickerComponent,
  ],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  protected readonly store = inject(SettingsService);
  protected readonly viewport = inject(GameViewportService);

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close, or once the debug menu has put a reported game in play. */
  readonly closed = output();

  /** Where the debug menu goes, below the settings. */
  private readonly menuHost = viewChild.required("menuHost", {
    read: ViewContainerRef,
  });

  /** Whether the debug menu is loading, which the drawer says where it goes. */
  protected readonly menuLoading = onDemandDebugMenu(
    inject(LOAD_DEBUG_MENU),
    () => this.menuHost(),
    this.open,
    [
      outputBinding("played", () => {
        this.closed.emit();
      }),
    ],
  );

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.store.update({ lessMotion });
  }

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }
}
