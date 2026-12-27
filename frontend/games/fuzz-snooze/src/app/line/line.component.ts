import { Component, computed, inject, input } from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import type { TouchWay } from "../../view/input/touch";
import type { ShownField } from "../board/shown_field";

/** Describes the line as it shows. */
interface Line {
  readonly words: string;
  /** Whether it says Jolt is ready, in the color of static. */
  readonly ready: boolean;
}

/** The player's next move as the line asks for it, by each way to slide by touch. */
const TOUCH_MOVES: Readonly<Record<TouchWay, string>> = {
  drag: "Drag",
  buttons: "Tap an arrow",
  tap: "Tap",
};

/** The same from the keys. */
const KEYS_MOVE = "Press ← or →";

/**
 * Shows the game's one line: what starts or resumes it while it holds still,
 * the wave as its flock comes or as it is cleared, and else that Jolt is
 * ready, or nothing.
 *
 * It is no live region: the announcer says what a player needs to hear.
 */
@Component({
  selector: "app-line",
  template: `
    @if (line(); as shown) {
      <p [class.ready]="shown.ready">{{ shown.words }}</p>
    }
  `,
  styleUrl: "./line.component.scss",
})
export class LineComponent {
  private readonly viewport = inject(GameViewportService);

  /** The game as the shell shows it. */
  readonly shown = input.required<ShownField>();

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** Whether the game takes what the player steers by, without which there is nothing to say. */
  readonly inPlay = input.required<boolean>();

  protected readonly line = computed<Line | null>(() => {
    if (!this.inPlay()) return null;
    const { waitsTo, cleared, wave, newFlock, charge } = this.shown();
    if (waitsTo !== null) {
      return { words: `${this.move()} to ${waitsTo}.`, ready: false };
    }
    if (cleared) return { words: `Wave ${wave} cleared!`, ready: false };
    if (newFlock !== null) {
      return { words: `Wave ${wave}: ${newFlock}`, ready: false };
    }
    return charge === 100 ? { words: "Jolt ready", ready: true } : null;
  });

  /** The player's next move, by touch on a touch screen, and else from the keys. */
  private readonly move = computed(() =>
    this.viewport.isTouchScreen() ? TOUCH_MOVES[this.way()] : KEYS_MOVE,
  );
}
