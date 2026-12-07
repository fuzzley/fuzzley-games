import {
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  type Signal,
  booleanAttribute,
  inject,
  input,
} from "@angular/core";

/** Describes an element registered to take initial focus when its dialog opens. */
export interface DialogFocusTarget {
  readonly element: HTMLElement;
  readonly active: Signal<boolean>;
}

/**
 * Holds the focus targets registered inside a single `<fz-dialog>`, provided
 * on `DialogComponent` so targets inside projected or nested views register
 * with their nearest enclosing dialog.
 */
export const DIALOG_FOCUS_TARGETS = new InjectionToken<Set<DialogFocusTarget>>(
  "DIALOG_FOCUS_TARGETS",
);

/**
 * Moves initial focus to its host element when the enclosing `<fz-dialog>`
 * opens, without needing an HTML `autofocus` attribute.
 *
 * Place it on a dialog heading (`<h2 fzDialogFocus tabindex="-1">`) or primary
 * control; bind `[fzDialogFocus]="condition"` to opt out dynamically (for
 * instance, keeping an input unfocused on a compact phone screen).
 */
@Directive({
  selector: "[fzDialogFocus]",
})
export class DialogFocusDirective {
  /** Whether this element requests initial focus when the dialog opens. */
  readonly fzDialogFocus = input(true, { transform: booleanAttribute });

  constructor() {
    const targets = inject(DIALOG_FOCUS_TARGETS, { optional: true });
    if (!targets) return;
    const target: DialogFocusTarget = {
      element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      active: this.fzDialogFocus,
    };
    targets.add(target);
    inject(DestroyRef).onDestroy(() => {
      targets.delete(target);
    });
  }
}
