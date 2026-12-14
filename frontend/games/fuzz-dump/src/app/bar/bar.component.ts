import { Component, computed, inject, input, output } from "@angular/core";
import { formatPoints } from "@fz/core/format";
import {
  type BarOverflowAction,
  BarOverflowComponent,
  type BarOverflowItem,
  HELP_MENU_ACTION,
  SETTINGS_MENU_ACTION,
  withHomeLink,
} from "@fz/game-ui/bar_overflow";
import { BarPauseComponent } from "@fz/game-ui/bar_pause";
import { soundMenuAction } from "@fz/game-ui/bar_sound";
import { GameBarComponent } from "@fz/game-ui/game_bar";
import { GameViewportService } from "@fz/game-ui/viewport";
import { IconComponent } from "@fz/ui/icon";
import type { ShownGame } from "../../rules/game/shown";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { WaitingComponent } from "../waiting/waiting.component";

/** Names an action the menu offers. */
type MenuAction = "help" | "settings" | "new-game" | "sound";

/** The menu's item that starts a new game, asking first while one is under way. */
const NEW_GAME_MENU_ACTION: BarOverflowAction<"new-game"> = {
  id: "new-game",
  label: "New game",
  icon: "plus",
};

/** Describes the game's figures as the bar writes them. */
interface BarFigures {
  readonly score: string;
  readonly level: string;
  readonly rows: string;
}

/**
 * Shows the game bar: the link home, the game's name, the score, the level
 * and the rows cleared, Waiting where the bar has room for it, Pause, and the
 * menu, which holds How to play, Settings, New game and Sound at every size,
 * and on the narrowest the link home too.
 *
 * The figures are those of the game the app hands the bar, the picture it
 * hands what else shows the game; the run's actions are the game service's.
 * The name is heard but not seen on a compact screen, so the figures keep
 * their room.
 */
@Component({
  selector: "app-bar",
  imports: [
    BarOverflowComponent,
    BarPauseComponent,
    GameBarComponent,
    IconComponent,
    WaitingComponent,
  ],
  host: {
    "[class.compact]": "viewport.isCompact()",
    "[class.rail]": 'viewport.barPlacement() === "end"',
  },
  templateUrl: "./bar.component.html",
  styleUrl: "./bar.component.scss",
})
export class BarComponent {
  protected readonly game = inject(GameService);
  protected readonly viewport = inject(GameViewportService);
  private readonly settings = inject(SettingsService);

  /** The game as the rules show it, whose figures the bar shows. */
  readonly shown = input.required<ShownGame>();

  /** Emitted when the player asks how to play. */
  readonly openHelp = output();

  /** Emitted when the player asks for the settings. */
  readonly openSettings = output();

  /** Emitted when the board should take the focus, as the game goes on. */
  readonly handBack = output();

  protected readonly figures = computed<BarFigures>(() => {
    const { score, level, rows } = this.shown();
    return {
      score: formatPoints(score),
      level: String(level),
      rows: formatPoints(rows),
    };
  });

  /** The menu, led by the link home where the bar has no room for it. */
  protected readonly menuItems = computed<
    readonly BarOverflowItem<MenuAction>[]
  >(() => {
    const actions: readonly BarOverflowAction<MenuAction>[] = [
      HELP_MENU_ACTION,
      SETTINGS_MENU_ACTION,
      NEW_GAME_MENU_ACTION,
      soundMenuAction(this.settings.settings().sound),
    ];
    return withHomeLink(actions, this.viewport.barHome());
  });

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
      case "help":
        this.openHelp.emit();
        break;
      case "settings":
        this.openSettings.emit();
        break;
      case "new-game":
        void this.game.newGame();
        break;
      case "sound":
        this.settings.update({ sound: !this.settings.settings().sound });
        break;
    }
  }
}
