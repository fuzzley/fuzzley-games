import { Component, computed, inject, input, output } from "@angular/core";
import {
  type BarOverflowAction,
  BarOverflowComponent,
  type BarOverflowItem,
  HELP_MENU_ACTION,
  NEW_GAME_MENU_ACTION,
  SETTINGS_MENU_ACTION,
  withHomeLink,
} from "@fz/game-ui/bar_overflow";
import { BarPauseComponent } from "@fz/game-ui/bar_pause";
import { GameBarComponent } from "@fz/game-ui/game_bar";
import { GameViewportService } from "@fz/game-ui/viewport";
import { GameService } from "../play/game.service";

/** The actions the menu offers at every size. */
const MENU_ACTIONS = [
  SETTINGS_MENU_ACTION,
  HELP_MENU_ACTION,
  NEW_GAME_MENU_ACTION,
] as const satisfies readonly BarOverflowAction[];

/** Names an action the menu offers. */
type MenuAction = (typeof MENU_ACTIONS)[number]["id"];

/**
 * Shows the game bar: the link home, the game's name, Pause, and the menu,
 * which holds Settings, How to play and New game at every size, and on the
 * narrowest the link home too.
 */
@Component({
  selector: "app-bar",
  imports: [BarOverflowComponent, BarPauseComponent, GameBarComponent],
  templateUrl: "./bar.component.html",
  styleUrl: "./bar.component.scss",
})
export class BarComponent {
  protected readonly game = inject(GameService);
  protected readonly viewport = inject(GameViewportService);

  /** Whether How to play is loading, which shows the menu's button busy. */
  readonly helpLoading = input.required<boolean>();

  /** Emitted when the player asks for the settings. */
  readonly openSettings = output();

  /** Emitted when the player asks for How to play. */
  readonly openHelp = output();

  /** Emitted when the board should take the focus, as the game goes on. */
  readonly handBack = output();

  /** Whether the bar stands as a rail at the end, too narrow to show the name. */
  protected readonly onRail = computed(
    () => this.viewport.barPlacement() === "end",
  );

  /** The menu, led by the link home where the bar has no room for it. */
  protected readonly menuItems = computed<
    readonly BarOverflowItem<MenuAction>[]
  >(() => withHomeLink(MENU_ACTIONS, this.viewport.barHome()));

  /**
   * Goes on with the paused game and hands the board the focus, which a
   * press on Resume from the keyboard took away.
   */
  protected resume(): void {
    this.game.resume();
    this.handBack.emit();
  }

  /** Carries out the action chosen from the menu. */
  protected chooseFromMenu(id: MenuAction): void {
    switch (id) {
      case "settings":
        this.openSettings.emit();
        break;
      case "help":
        this.openHelp.emit();
        break;
      case "new-game":
        void this.game.newGame();
        break;
    }
  }
}
