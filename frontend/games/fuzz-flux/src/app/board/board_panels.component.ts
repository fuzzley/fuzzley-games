import { Component, computed, input, output, viewChild } from "@angular/core";
import { KeepKeysDirective } from "@fz/phaser/canvas";
import { IconComponent } from "@fz/ui/icon";
import type { Pictures } from "../../view/art/pictures";
import type { RunState } from "../../view/run_state";
import { LevelFiguresComponent } from "../bar/level_figures.component";
import { LevelTitleComponent } from "../bar/level_title.component";

/** Describes the inline styles placing the left and right panels over the board's canvas. */
export interface BoardPanelStyles {
  readonly left: Readonly<Record<string, string>>;
  readonly right: Readonly<Record<string, string>>;
}

/**
 * Shows a wide window's panels beside the board: the level's number, name,
 * figures and (on a phone on its side) new-thing line on the left, and Hint
 * and Restart on the right; or, on a phone on its side that spares no panels,
 * the new-thing line left of the board.
 */
@Component({
  selector: "app-board-panels",
  imports: [
    IconComponent,
    KeepKeysDirective,
    LevelFiguresComponent,
    LevelTitleComponent,
  ],
  templateUrl: "./board_panels.component.html",
  styleUrl: "./board_panels.component.scss",
})
export class BoardPanelsComponent {
  /** What the shell shows of the level in play. */
  readonly state = input.required<RunState>();

  /** The pictures of the pieces, or null before the board has baked them. */
  readonly pictures = input.required<Pictures | null>();

  /** Where the left and right panels lie over the board's canvas, or null where the room spares none. */
  readonly panels = input.required<BoardPanelStyles | null>();

  /** Where the room left of the board lies when no panels show, or null. */
  readonly besideBoard = input<Readonly<Record<string, string>> | null>(null);

  /** The line about what the level brings in new where the panel or room beside the board shows it, or null. */
  readonly line = input<string | null>(null);

  /** Emitted for Hint. */
  readonly hint = output();

  /** Emitted for Restart. */
  readonly restart = output();

  /** The level's figures in the left panel, where the panels are showing, or undefined. */
  readonly figures = viewChild(LevelFiguresComponent);

  /** The line about what the level brings in new left of the board, where the room spares no panels, or null. */
  protected readonly lineBesideBoard = computed(() => {
    const line = this.line();
    const room = this.besideBoard();
    return line !== null && room !== null ? { line, room } : null;
  });
}
