import { Component, computed, inject, output } from "@angular/core";
import {
  type BarOverflowAction,
  BarOverflowComponent,
  type BarOverflowItem,
  SETTINGS_MENU_ACTION,
  withHomeLink,
} from "@fz/game-ui/bar_overflow";
import { BarSoundComponent, soundMenuAction } from "@fz/game-ui/bar_sound";
import { GameBarComponent } from "@fz/game-ui/game_bar";
import { GameViewportService } from "@fz/game-ui/viewport";
import { IconComponent } from "@fz/ui/icon";
import { SettingsService } from "../settings/settings.service";

/** Names an action the overflow menu offers. */
type MenuAction = "sound" | "settings";

/**
 * Shows the game bar: the link home, the game's name, and Sound and
 * Settings, which on a compact screen move into the overflow menu, as on
 * the narrowest the link home does too.
 */
@Component({
  selector: "app-bar",
  imports: [
    BarOverflowComponent,
    BarSoundComponent,
    GameBarComponent,
    IconComponent,
  ],
  templateUrl: "./bar.component.html",
  styleUrl: "./bar.component.scss",
})
export class BarComponent {
  protected readonly viewport = inject(GameViewportService);
  private readonly settings = inject(SettingsService);

  /** Emitted when the player asks for the settings. */
  readonly openSettings = output();

  protected readonly sound = computed(() => this.settings.settings().sound);

  /** Whether the bar stands as a rail at the end, too narrow to show the name. */
  protected readonly onRail = computed(
    () => this.viewport.barPlacement() === "end",
  );

  /** The overflow menu, led by the link home where the bar has no room for it. */
  protected readonly overflowItems = computed<
    readonly BarOverflowItem<MenuAction>[]
  >(() => {
    const actions: readonly BarOverflowAction<MenuAction>[] = [
      soundMenuAction(this.sound()),
      SETTINGS_MENU_ACTION,
    ];
    return withHomeLink(actions, this.viewport.barHome());
  });

  /** Turns the sound on or off, which the settings keep. */
  protected toggleSound(): void {
    this.settings.update({ sound: !this.sound() });
  }

  /** Carries out the action chosen from the overflow menu. */
  protected chooseFromMenu(id: MenuAction): void {
    switch (id) {
      case "sound":
        this.toggleSound();
        break;
      case "settings":
        this.openSettings.emit();
        break;
    }
  }
}
