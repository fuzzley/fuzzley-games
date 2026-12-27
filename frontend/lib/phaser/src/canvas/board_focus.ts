import {
  ElementRef,
  Injector,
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
   * button on the board that has the focus, such as its card's, keeps it.
   */
  readonly take: () => void;
}

/**
 * Hands the focus to the element of the component it is called in, for a
 * board whose own element is its tab stop.
 *
 * On an element with no `tabindex`, it does nothing and gives no error, so a
 * board whose tab stop lies inside it focuses that itself.
 *
 * Call it in a component's or a directive's injection context, as a field's
 * initializer is; anywhere else it throws.
 */
export function boardFocus(): BoardFocus {
  assertInInjectionContext(boardFocus);
  const board = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return {
    focus: (options) => {
      afterNextRender(
        () => {
          board.focus(options);
        },
        { injector },
      );
    },
    take: () => {
      if (!board.contains(board.ownerDocument.activeElement)) {
        board.focus({ preventScroll: true });
      }
    },
  };
}
