import { Component, computed, effect, inject, input } from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerService } from "@fz/ui/announcer";
import { JOLT_READY, clearedLine, waveLine } from "../../rules/run/describe";
import type { TouchWay } from "../../view/input/touch";
import type { ShownField } from "../board/shown_field";

/** Describes the line as it shows. */
interface Line {
  readonly words: string;
  /** Whether it says Jolt is ready, in the color of static. */
  readonly ready: boolean;
}

/** Names the player's next move, as the line shows it and as a screen reader says it. */
interface Move {
  readonly shown: string;
  readonly said: string;
}

/** The player's next move as the line asks for it, by each way to slide by touch. */
const TOUCH_MOVES: Readonly<Record<TouchWay, string>> = {
  drag: "Drag",
  buttons: "Tap an arrow",
  tap: "Tap",
};

/** The same from the keys, said by their names, as a screen reader may not read an arrow. */
const KEYS_MOVE: Move = { shown: "Press ← or →", said: "Press Left or Right" };

/**
 * Shows the game's one line: what starts or resumes it while it holds still,
 * the wave as its flock comes or as it is cleared, and else that Jolt is
 * ready, or nothing.
 *
 * It is no live region: the announcer says what a player needs to hear, which
 * for the most part the game has it say as it happens. What starts or resumes
 * the game is the line's to say, as it alone knows the way the player slides.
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
  private readonly announcer = inject(AnnouncerService);

  /** The game as the shell shows it. */
  readonly shown = input.required<ShownField>();

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** Whether the game takes what the player steers by, without which there is nothing to say. */
  readonly inPlay = input.required<boolean>();

  /** How many games have begun, so that each has what starts it said. */
  readonly runs = input.required<number>();

  /** What starts or resumes the game while it holds still, or null while it goes on. */
  private readonly prompt = computed<Move | null>(() => {
    const { waitsTo } = this.shown();
    if (!this.inPlay() || waitsTo === null) return null;
    const { shown, said } = this.move();
    return {
      shown: `${shown} to ${waitsTo}.`,
      said: `${said} to ${waitsTo}.`,
    };
  });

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

  /** The player's next move, by touch on a touch screen, and else from the keys. */
  private readonly move = computed<Move>(() => {
    if (!this.viewport.isTouchScreen()) return KEYS_MOVE;
    const words = TOUCH_MOVES[this.way()];
    return { shown: words, said: words };
  });

  constructor() {
    effect(() => {
      // Said again for a new game begun as the last one waited too, since what
      // was said is cleared as a game begins.
      this.runs();
      const prompt = this.prompt();
      if (prompt !== null) this.announcer.say(prompt.said);
    });
  }
}
