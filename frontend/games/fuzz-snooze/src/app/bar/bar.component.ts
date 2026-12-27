import { Component, computed, inject, output } from "@angular/core";
import {
  BarOverflowComponent,
  type BarOverflowItem,
  SETTINGS_MENU_ACTION,
  withHomeLink,
} from "@fz/game-ui/bar_overflow";
import { GameBarComponent } from "@fz/game-ui/game_bar";
import { GameViewportService } from "@fz/game-ui/viewport";

/**
 * Shows the game bar: the link home, the game's name, and the menu, which
 * holds Settings at every size, and on the narrowest the link home too.
 */
@Component({
  selector: "app-bar",
  imports: [BarOverflowComponent, GameBarComponent],
  templateUrl: "./bar.component.html",
  styleUrl: "./bar.component.scss",
})
export class BarComponent {
  protected readonly viewport = inject(GameViewportService);

  /** Emitted when the player asks for the settings. */
  readonly openSettings = output();

  /** Whether the bar stands as a rail at the end, too narrow to show the name. */
  protected readonly onRail = computed(
    () => this.viewport.barPlacement() === "end",
  );

  /** The menu, led by the link home where the bar has no room for it. */
  protected readonly menuItems = computed<
    readonly BarOverflowItem<"settings">[]
  >(() => withHomeLink([SETTINGS_MENU_ACTION], this.viewport.barHome()));
}
