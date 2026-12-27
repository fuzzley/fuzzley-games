import {
  ElementRef,
  Injector,
  type Signal,
  afterNextRender,
  assertInInjectionContext,
  inject,
} from "@angular/core";

/** Puts the focus on a board, as a run begins and for a press on it. */
export interface BoardFocus {
  /** Puts the focus on the board after Angular's next render, as a run begins. */
  readonly focus: (options?: FocusOptions) => void;
  /**
   * Takes the focus for a press on the board, which Phaser's pointer
   * otherwise keeps from it, so the keys work after a tap or a click. A
   * button inside the board's tab stop that has the focus, such as a card's
   * there, keeps it, and one beside it doesn't.
   */
  readonly take: () => void;
}

/**
 * Hands the focus to a board's tab stop: the element of the component it is
 * called in, or the one inside it whose view query it is given.
 *
 * On an element with no `tabindex`, it does nothing and gives no error.
 *
 * Call it in a component's or a directive's injection context, as a field's
 * initializer is; anywhere else it throws.
 */
export function boardFocus(
  inside?: Signal<ElementRef<HTMLElement>>,
): BoardFocus {
  assertInInjectionContext(boardFocus);
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const injector = inject(Injector);
  const tabStop = (): HTMLElement => (inside?.() ?? host).nativeElement;
  return {
    focus: (options) => {
      afterNextRender(
        () => {
          tabStop().focus(options);
        },
        { injector },
      );
    },
    take: () => {
      const board = tabStop();
      if (!board.contains(board.ownerDocument.activeElement)) {
        board.focus({ preventScroll: true });
      }
    },
  };
}
