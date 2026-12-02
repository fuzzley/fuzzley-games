import { Component, inject, input, output } from "@angular/core";
import { LessMotionSettingComponent } from "@fz/game-ui/motion";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { type ConfirmRequest, ConfirmService } from "@fz/ui/confirm";
import { ThemePickerComponent } from "@fz/ui/theme";
import { gameBegun } from "../../rules/game/act";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";

/** What New game asks before it throws away everything the player has. */
const NEW_GAME_QUESTION: ConfirmRequest = {
  title: "Start a new game?",
  message: "You'll lose the look you've made.",
  confirmLabel: "New game",
  tone: "danger",
};

/**
 * Shows the settings in a drawer (`<fz-settings-drawer>`, which brings
 * Report a bug and the build's line): Less motion, the sound and the
 * palette, each taken at once and kept for the next visit; and New game,
 * which asks first, and on a yes starts again with nothing kept and
 * closes the drawer.
 */
@Component({
  selector: "app-settings",
  imports: [
    AnnouncerComponent,
    LessMotionSettingComponent,
    SettingsDrawerComponent,
    ThemePickerComponent,
  ],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  protected readonly store = inject(SettingsService);
  private readonly game = inject(GameService);
  private readonly confirm = inject(ConfirmService);

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close, or once a new game has begun. */
  readonly closed = output();

  /** Turns Less motion on or off, as its setting says. */
  protected setLessMotion(lessMotion: boolean): void {
    this.store.update({ lessMotion });
  }

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }

  /** Asks before starting a new game, and on a yes starts one with nothing kept. */
  protected async newGame(): Promise<void> {
    if (!(await this.confirm.ask(NEW_GAME_QUESTION))) return;
    this.game.takeUp(gameBegun(NEW_HOUSE));
    this.closed.emit();
  }
}
