import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import type { TouchWay } from "../../view/input/touch";
import { SHARED_HELD_WAYS } from "./held_ways";
import { ThumbButtonDirective } from "./thumb_button.directive";

/** Describes a button to slide by. */
interface SlideButton {
  readonly way: "left" | "right";
  readonly side: -1 | 1;
  readonly name: string;
}

const SLIDE_BUTTONS: readonly SlideButton[] = [
  { way: "left", side: -1, name: "Slide left" },
  { way: "right", side: 1, name: "Slide right" },
];

/** What a finger does on the strip to slide you, by each way to slide by touch, or null where buttons stand on it. */
const HINTS: Readonly<Record<TouchWay, string | null>> = {
  drag: "Drag to slide",
  tap: "Tap where to go",
  buttons: null,
};

/** The hold, in milliseconds, under which the game may never have seen a button held: a frame at 30 a second, as on a phone saving its power. */
const LONG_FRAME_MS = 1000 / 30;

/**
 * Shows the strip for a thumb: what a finger does there to slide you, which
 * the board under it hears, or the two buttons to slide by.
 *
 * A slide button held slides you and sends up sparks. One pressed with no
 * hold, as from the keyboard or a screen reader, slides you a step.
 */
@Component({
  selector: "app-strip",
  imports: [IconComponent, ThumbButtonDirective],
  templateUrl: "./strip.component.html",
  styleUrl: "./strip.component.scss",
})
export class StripComponent {
  private readonly held = inject(SHARED_HELD_WAYS);

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** Whether the game takes what the player steers by. */
  readonly inPlay = input.required<boolean>();

  /** Emits after a press with a finger or a mouse, for the board to take the focus. */
  readonly handBack = output();

  protected readonly buttons = SLIDE_BUTTONS;
  protected readonly hint = computed(() => HINTS[this.way()]);

  constructor() {
    // A finger's lifting may never come once the game stops, as when the page
    // loses the focus, or once the buttons go.
    effect(() => {
      if (this.inPlay() && this.hint() === null) return;
      untracked(() => {
        this.letGo();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.letGo();
    });
  }

  /** Takes a button held. */
  protected hold(button: SlideButton): void {
    this.held.press(nameOf(button), [button.way, "sparks"]);
  }

  /** Lets go of a button, having slid you a step if it was held too short to be seen. */
  protected release(button: SlideButton, heldMs: number): void {
    this.held.release(nameOf(button));
    if (heldMs < LONG_FRAME_MS) this.nudge(button);
  }

  /** Slides you a step. */
  protected nudge({ side }: SlideButton): void {
    this.held.nudge(side);
  }

  /** Lets go of both buttons. */
  private letGo(): void {
    for (const button of SLIDE_BUTTONS) this.held.release(nameOf(button));
  }
}

/** Returns what a button's hold goes by, a name no key has. */
function nameOf({ way }: SlideButton): string {
  return `${way} button`;
}
