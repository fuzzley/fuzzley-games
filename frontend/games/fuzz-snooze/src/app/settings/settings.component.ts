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
import { ChoiceListComponent } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import type { Speed } from "../../rules/speed";
import type { DragSpeed, TouchWay } from "../../view/input/touch";
import { LOAD_DEBUG_MENU } from "../debug/load_debug_menu";
import { GameService } from "../play/game.service";
import { DRAG_SPEED_CHOICES, SPEED_CHOICES, TOUCH_CHOICES } from "./choices";
import { type Settings, SettingsService } from "./settings.service";

/**
 * Shows the settings in a drawer: the sound, the speed, how you slide and
 * spark, Less motion and the palette, each kept for the next visit.
 *
 * A speed other than the game's starts a new game, once the player agrees to
 * lose one under way. The rest are taken at once.
 *
 * Where `DEBUG_MENU` offers it, the debug menu (`<app-debug-menu>`) stands
 * below them, loaded once the drawer is first drawn (`onDemandDebugMenu()`),
 * so a page that doesn't offer it never loads its chunk.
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
  private readonly store = inject(SettingsService);
  private readonly game = inject(GameService);

  protected readonly settings = this.store.settings;

  protected readonly lessMotion = this.store.lessMotion;

  protected readonly speeds = SPEED_CHOICES;

  protected readonly ways = TOUCH_CHOICES;

  protected readonly dragSpeeds = DRAG_SPEED_CHOICES;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close, or once the debug menu has loaded a report. */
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
      outputBinding("reportLoaded", () => {
        this.closed.emit();
      }),
    ],
  );

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.change({ sound });
  }

  /** Sets the speed, starting a game at it where the one in play goes at another, asking first if it is under way. */
  protected chooseSpeed(speed: Speed): void {
    this.game.sounds.add("button");
    void this.game.changeSpeed(speed);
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
    this.game.sounds.add("button");
  }
}
