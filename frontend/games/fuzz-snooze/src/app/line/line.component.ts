import { Component, computed, input } from "@angular/core";
import { JOLT_READY, clearedLine, waveLine } from "../../rules/run/describe";
import type { ShownField } from "../board/shown_field";
import type { Prompt } from "./prompt";

/** Describes the line as it shows. */
interface Line {
  readonly words: string;
  /** Whether it says Jolt is ready, in the color of static. */
  readonly ready: boolean;
}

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
  /** The game as the shell shows it. */
  readonly shown = input.required<ShownField>();

  /** What asks for the player's next move, or null while the game goes on. */
  readonly prompt = input.required<Prompt | null>();

  /** Whether the game takes what the player steers by, without which there is nothing to say. */
  readonly inPlay = input.required<boolean>();

  protected readonly line = computed<Line | null>(() => {
    if (!this.inPlay()) return null;
    const prompt = this.prompt();
    if (prompt !== null) return { words: prompt.shown, ready: false };
    const { cleared, wave, newFlock, charge } = this.shown();
    if (cleared) return { words: clearedLine(wave), ready: false };
    if (newFlock !== null) {
      return { words: waveLine(wave, newFlock), ready: false };
    }
    return charge === 100 ? { words: JOLT_READY, ready: true } : null;
  });
}
