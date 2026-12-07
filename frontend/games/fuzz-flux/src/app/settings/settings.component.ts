import {
  Component,
  ViewContainerRef,
  inject,
  input,
  output,
  outputBinding,
  viewChild,
} from "@angular/core";
import { onDemandDebugMenu } from "@fz/game-ui/debug_menu";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ChoiceListComponent, type ChoiceOption } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import { SPEEDS, type Speed } from "../../view/timeline/config/pace";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
import { SettingsService } from "./settings.service";
import { SPEED_NAMES } from "./speed_names";

/** What the drawer says under each speed's name. */
const SPEED_DETAILS: Readonly<Record<Speed, string>> = {
  normal: "Easy to follow every bunch.",
  fast: "Quicker, for levels you know well.",
};

/** Each speed, as the drawer offers it. */
const SPEED_CHOICES: readonly ChoiceOption<Speed>[] = SPEEDS.map((id) => ({
  id,
  name: SPEED_NAMES[id],
  detail: SPEED_DETAILS[id],
}));

/**
 * Shows the settings in a drawer (`<fz-settings-drawer>`): the speed a
 * move plays at (C6), Less motion (C7), the sound and the palette, each
 * taken at once and kept for the next visit; and, where `DEBUG_MENU`
 * offers it, the debug menu (`<app-debug-menu>`) below them, loaded once
 * the drawer is first drawn (`onDemandDebugMenu()`), so a page that doesn't
 * offer it never loads it, saying it loads meanwhile; one that fails to load
 * the announcer says so, if the drawer is open, and the drawer tries again as
 * it next opens.
 */
@Component({
  selector: "app-settings",
  imports: [
    ChoiceListComponent,
    LessMotionSettingComponent,
    SettingsDrawerComponent,
    ThemePickerComponent,
  ],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  protected readonly store = inject(SettingsService);

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close, or once the debug menu has put a deal or a reported state in play. */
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

  protected readonly speeds = SPEED_CHOICES;

  /** Sets how fast a move plays. */
  protected chooseSpeed(speed: Speed): void {
    this.store.update({ speed });
  }

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.store.update({ lessMotion });
  }

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }
}
