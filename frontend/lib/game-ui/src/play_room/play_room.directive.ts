import { DOCUMENT } from "@angular/common";
import {
  Directive,
  ElementRef,
  effect,
  inject,
  output,
  untracked,
} from "@angular/core";
import { GameViewportService } from "../viewport";

/**
 * Says why a game in play should pause: the focus left its room, the page
 * was hidden, or the screen turned.
 */
export type AwayReason = "focus" | "hidden" | "turned";

/** What can take the focus, which a press on it moves there. */
const FOCUSABLE = "button, a[href], input, select, textarea, [tabindex]";

/** What marks a sheet the game raises over its room (`[fzRoomSheet]`). */
const ROOM_SHEET = "[data-fz-room-sheet]";

/**
 * Marks a sheet a game raises over its play room by itself, such as a
 * result rising after the last move, so the focus it takes is play going
 * on, not the player looking away (`[fzPlayRoom]`).
 */
@Directive({
  selector: "[fzRoomSheet]",
  host: { "data-fz-room-sheet": "" },
})
export class RoomSheetDirective {}

/**
 * Marks the room a game is played in, and says through `away` whenever the
 * player looks away from it.
 *
 * The room is the board and the controls whose keys steer it. The player
 * looks away when the focus leaves the room, or a sheet the game raises
 * over it (`[fzRoomSheet]`), for anywhere else, the page is hidden, or the
 * screen turns, which moves the board while they can't watch it; pausing
 * is the app's. While the focus is in the room, a press anywhere on the page
 * on what can't take the focus, such as the space beside the board or the
 * bar's text, keeps it there, rather than leaving it on the page and
 * stranding the keys.
 */
@Directive({
  selector: "[fzPlayRoom]",
  host: {
    "(document:focusout)": "noticeFocusLeaving($event)",
    "(document:visibilitychange)": "noticePageHidden()",
    "(document:pointerdown)": "keepFocus($event)",
  },
})
export class PlayRoomDirective {
  /** Emits why the game should pause, each time the player looks away. */
  readonly away = output<AwayReason>();

  private readonly room = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly viewport = inject(GameViewportService);

  /** Whether the window was upright when last looked at, to tell a turn. */
  private wasPortrait: boolean | null = null;

  constructor() {
    effect(() => {
      const portrait = this.viewport.isPortrait();
      const turned = this.wasPortrait !== null && portrait !== this.wasPortrait;
      this.wasPortrait = portrait;
      if (turned) {
        untracked(() => {
          this.away.emit("turned");
        });
      }
    });
  }

  /**
   * Says the player looked away once the focus leaves the room, or a sheet
   * the game raised over it, for anywhere else.
   */
  protected noticeFocusLeaving(event: FocusEvent): void {
    if (!this.holds(event.target) || this.holds(event.relatedTarget)) return;
    this.away.emit("focus");
  }

  /** Returns whether what the focus moves from or to is in the room, or in a sheet the game raised over it. */
  private holds(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return (
      this.room.nativeElement.contains(target) ||
      target.closest(ROOM_SHEET) !== null
    );
  }

  /** Says the player looked away as the page goes out of sight. */
  protected noticePageHidden(): void {
    if (this.document.visibilityState === "hidden") this.away.emit("hidden");
  }

  /**
   * Keeps the focus where it is through a main press on what can't take it,
   * while the focus is in the room.
   */
  protected keepFocus(event: PointerEvent): void {
    if (event.button !== 0) return;
    if (!this.room.nativeElement.contains(this.document.activeElement)) return;
    const target = event.target;
    if (target instanceof Element && !target.closest(FOCUSABLE)) {
      event.preventDefault();
    }
  }
}
