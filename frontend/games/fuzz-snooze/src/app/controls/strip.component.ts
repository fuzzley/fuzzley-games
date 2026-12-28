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
import type { HeldWay } from "../../view/input/held_ways";
import type { TouchWay } from "../../view/input/touch";
import { SHARED_HELD_WAYS } from "./held_ways";
import { ThumbButtonDirective } from "./thumb_button.directive";

/** Describes a button to slide by. */
interface SlideButton {
  readonly way: "left" | "right";
  readonly name: string;
}

const SLIDE_BUTTONS: readonly SlideButton[] = [
  { way: "left", name: "Slide left" },
  { way: "right", name: "Slide right" },
];

/** What a finger does on the strip to slide you, by each way to slide by touch, or null where buttons stand on it. */
const HINTS: Readonly<Record<TouchWay, string | null>> = {
  drag: "Drag to slide",
  tap: "Tap where to go",
  buttons: null,
};

/** The hold, in milliseconds, under which a press is too short for a finger's: a switch's or a screen reader's, which holds nothing though a frame may have come in it. */
const NO_HOLD_MS = 1000 / 30;

/**
 * Shows the strip for a thumb: what a finger does there to slide you, which
 * the board under it hears, or the two buttons to slide by.
 *
 * A slide button held slides you and sends up sparks. One pressed with no
 * hold, as from the keyboard or a screen reader, nudges you and sends up one.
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
    this.held.press(nameOf(button), askedBy(button));
  }

  /** Lets go of a button, held for so long. */
  protected release(button: SlideButton, heldMs: number): void {
    const wasTap = this.held.release(nameOf(button));
    if (!wasTap && heldMs < NO_HOLD_MS) this.tap(button);
  }

  /** Takes a button pressed with no hold. */
  protected tap(button: SlideButton): void {
    this.held.tap(askedBy(button));
  }

  /** Lets go of both buttons. */
  private letGo(): void {
    for (const button of SLIDE_BUTTONS) this.held.forget(nameOf(button));
  }
}

/** Returns what a button asks for: its way, and sparks. */
function askedBy({ way }: SlideButton): readonly HeldWay[] {
  return [way, "sparks"];
}

/** Returns what a button's hold goes by, a name no key has. */
function nameOf({ way }: SlideButton): string {
  return `${way} button`;
}
