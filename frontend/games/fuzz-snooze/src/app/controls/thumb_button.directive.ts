import { Directive, effect, input, output } from "@angular/core";
import { KeepKeysDirective } from "@fz/phaser/canvas";

/** Holds the finger or the mouse on a button: which it is, and when it landed, by its events' own time. */
interface Hold {
  readonly pointerId: number;
  readonly landedAt: number;
}

/**
 * Makes a button one to play by: it acts as a finger or a mouse lands on it,
 * and leaves the keys with the board; from the keyboard or a screen reader,
 * which land nothing on it, it acts at the click, and keeps the focus.
 *
 * It keeps its own keys, so Space presses it rather than sending up a spark.
 * Dim, it can still take the focus, so none falls off it as it dims.
 */
@Directive({
  selector: "button[appThumbButton]",
  hostDirectives: [KeepKeysDirective],
  host: {
    "[attr.aria-disabled]": "!able()",
    "(pointerdown)": "land($event)",
    "(pointerup)": "lift($event)",
    "(pointercancel)": "lift($event)",
    "(pointerleave)": "lift($event)",
    "(click)": "click($event)",
    "(keydown.enter)": "dropRepeat($event)",
  },
})
export class ThumbButtonDirective {
  /** Whether a press does anything now, without which the button is dim. */
  readonly able = input.required<boolean>();

  /** Emits as a finger or a mouse lands on the button, dim or not, for the board to take the focus. */
  readonly handBack = output();

  /** Emits as a finger or a mouse lands on the button with none on it. */
  readonly landed = output();

  /**
   * Emits as the finger that landed lifts, wherever it slid to meanwhile, or
   * the mouse lifts or slides off, with how long it was there, in
   * milliseconds: never for one still there as the button dims.
   */
  readonly lifted = output<number>();

  /** Emits for a press that landed nothing on the button, once however long its key is held. */
  readonly clicked = output();

  /** The finger or the mouse on the button, or null with none on it. */
  private hold: Hold | null = null;

  constructor() {
    // The lift of a finger there as the game stops may never be heard, and
    // the button would wait for it, deaf to every later one.
    effect(() => {
      if (!this.able()) this.hold = null;
    });
  }

  protected land(event: PointerEvent): void {
    if (event.button !== 0) return;
    // Or the button would take the focus.
    event.preventDefault();
    this.handBack.emit();
    if (!this.able() || this.hold !== null) return;
    this.hold = { pointerId: event.pointerId, landedAt: event.timeStamp };
    this.landed.emit();
  }

  protected lift(event: PointerEvent): void {
    if (event.pointerId !== this.hold?.pointerId) return;
    const heldMs = event.timeStamp - this.hold.landedAt;
    this.hold = null;
    this.lifted.emit(heldMs);
  }

  protected click(event: MouseEvent): void {
    // A finger's or a mouse's click counts its presses, and acted as it landed.
    if (event.detail === 0 && this.able()) this.clicked.emit();
  }

  /** Keeps a held Enter from pressing the button again and again, as a browser has it do. */
  protected dropRepeat(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) event.preventDefault();
  }
}
