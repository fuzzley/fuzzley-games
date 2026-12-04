import { Component, computed, inject, input, output } from "@angular/core";
import {
  type BarOverflowItem,
  BarOverflowComponent,
  SETTINGS_MENU_ACTION,
  withHomeLink,
} from "@fz/game-ui/bar_overflow";
import { BarSoundComponent } from "@fz/game-ui/bar_sound";
import { GameBarComponent } from "@fz/game-ui/game_bar";
import { GameViewportService } from "@fz/game-ui/viewport";
import { IconComponent } from "@fz/ui/icon";
import { ThemeService } from "@fz/ui/theme";
import { ViewKitService } from "../play/view_kit.service";

/** Names an action the overflow menu offers: Settings, its one. */
type MenuAction = "settings";

/**
 * Shows the game bar (`<fz-game-bar>`): the link home, Liana's mark (C24)
 * and the game's name, then Hint while a visit is in play, Sound, How to
 * play and Settings, asking the app for each. House is the stage's, at its
 * fourth corner.
 *
 * A compact bar leaves the name to a screen reader, as it has no room for
 * it beside the buttons, and moves Settings into the overflow menu, as on
 * the narrowest it does the link home. The mark is a picture with no name
 * of its own, the name beside it saying whose it is, and shows once the
 * view's parts have arrived.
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
  host: {
    "[class.rail]": "rail()",
  },
})
export class BarComponent {
  protected readonly viewport = inject(GameViewportService);
  private readonly theme = inject(ThemeService);
  private readonly views = inject(ViewKitService);

  /** Whether Hint is pressed, each tile showing its thing's styles, or null while no visit is in play, which leaves Hint out. */
  readonly hints = input<boolean | null>(null);

  /** Whether the player wants sound. */
  readonly soundOn = input.required<boolean>();

  /** Whether How to play is loading after a press, which shows its button busy. */
  readonly helpLoading = input(false);

  /** Whether the settings are loading after a press, which shows Settings busy, or the overflow menu's button that holds it. */
  readonly settingsLoading = input(false);

  /** Emitted for Hint, to show each tile's styles or hide them. */
  readonly toggleHints = output();

  /** Emitted for Sound, to turn the sound on or off. */
  readonly toggleSound = output();

  /** Emitted for How to play. */
  readonly openHelp = output();

  /** Emitted for Settings. */
  readonly openSettings = output();

  /** Whether Hint shows, as it does while a visit is in play. */
  protected readonly hintShown = computed(() => this.hints() !== null);

  /** Whether the bar stands down a side of the window, as narrow as a button. */
  protected readonly rail = computed(() => {
    const placement = this.viewport.barPlacement();
    return placement === "start" || placement === "end";
  });

  /** Liana's mark in the palette's mode, as an image's address, or null until the view's parts have arrived. */
  protected readonly mark = computed(
    () => this.views.kit()?.LIANA_MARKS[this.theme.mode()] ?? null,
  );

  /** The overflow menu, led by the link home where the bar has no room for it. */
  protected readonly overflowItems = computed(() => {
    const actions: readonly BarOverflowItem<MenuAction>[] = [
      SETTINGS_MENU_ACTION,
    ];
    return withHomeLink(actions, this.viewport.barHome());
  });
}
