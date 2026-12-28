import {
  type AfterRenderRef,
  Component,
  DestroyRef,
  type ElementRef,
  Injector,
  type OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import {
  DIALOG_FOCUS_TARGETS,
  type DialogFocusTarget,
} from "./dialog_focus.directive";
import { DIALOG_OPEN_STATES } from "./dialog.service";

/** Names the role a dialog takes. */
export type DialogRole = "dialog" | "alertdialog";

/**
 * Names how the page behind a dialog looks: `glass`, dimmed and blurred, or
 * `clear`, left as it is, for a panel about what the page shows.
 */
export type DialogBackdrop = "glass" | "clear";

/**
 * Shows projected content in a native `<dialog>`, which supplies the focus
 * trap, Escape, focus restore and inert background.
 *
 * The host owns the open state: the dialog never closes itself, only asks to
 * through `closed`, so the host lowers `open` in return, or keeps it, and the
 * dialog with it. While `open` holds, the dialog counts in
 * `DialogService.anyOpen`. A descendant marked with `fzDialogFocus` receives
 * initial focus when the dialog opens.
 */
@Component({
  selector: "fz-dialog",
  templateUrl: "./dialog.component.html",
  styleUrl: "./dialog.component.scss",
  providers: [
    {
      provide: DIALOG_FOCUS_TARGETS,
      useFactory: () => new Set<DialogFocusTarget>(),
    },
  ],
})
export class DialogComponent implements OnInit {
  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** The dialog's accessible name. */
  readonly label = input("");

  /**
   * The id of the element that says what the dialog is about, announced after
   * its name.
   */
  readonly describedBy = input("");

  /** `alertdialog` for a prompt that interrupts to ask, else `dialog`. */
  readonly dialogRole = input<DialogRole>("dialog");

  /** Whether Escape, a phone's back gesture and a backdrop click dismiss the dialog. */
  readonly dismissible = input(true);

  /**
   * Whether a backdrop click dismisses a dismissible dialog, as Escape does;
   * false for one a stray click must not put away, such as a game's result
   * over a board the player may still be tapping.
   */
  readonly closesOnBackdrop = input(true);

  /** How the page behind looks while the dialog is open. */
  readonly backdrop = input<DialogBackdrop>("glass");

  /** Emitted when the dialog asks to close, on Escape or a backdrop click. */
  readonly closed = output();

  /**
   * What may close the dialog but its host: nothing, where it isn't
   * dismissible. Refusing Escape as it comes isn't enough, as a browser lets a
   * page refuse it once, then closes the dialog at the next unless the player
   * does something else between.
   */
  protected readonly closedBy = computed(() =>
    this.dismissible() ? null : "none",
  );

  private readonly dialogRef =
    viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  /** Counts the Escapes no page may refuse, at each of which the browser closes the dialog. */
  private readonly closedByBrowser = signal(0);

  private readonly openStates = inject(DIALOG_OPEN_STATES);
  private readonly focusTargets = inject(DIALOG_FOCUS_TARGETS);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private pendingFocus: AfterRenderRef | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialogRef().nativeElement;
      const shouldBeOpen = this.open();
      // Read so a dialog the browser closes opens again where its host keeps
      // it open.
      this.closedByBrowser();

      // `showModal()` throws if the dialog is already open, and `close()` on a
      // closed dialog fires a spurious `close` event, so both are guarded.
      if (shouldBeOpen && !dialog.open) {
        dialog.showModal();
        this.pendingFocus?.destroy();
        // Deferred past the current render pass so projected child components
        // finish creating `@if` targets and binding `[fzDialogFocus]` /
        // `[disabled]` before focus is moved.
        this.pendingFocus = afterNextRender(
          () => {
            this.pendingFocus = null;
            if (dialog.open) {
              this.focusInitialTarget();
            }
          },
          { injector: this.injector },
        );
      } else if (!shouldBeOpen && dialog.open) {
        this.pendingFocus?.destroy();
        this.pendingFocus = null;
        dialog.close();
      }
    });
  }

  /**
   * Joins the page's dialogs, once `open` has its first value, which reading
   * before then throws, and leaves them as the dialog goes.
   */
  ngOnInit(): void {
    const open = this.open;
    this.openStates.update((states) => [...states, open]);
    this.destroyRef.onDestroy(() => {
      this.openStates.update((states) =>
        states.filter((state) => state !== open),
      );
    });
  }

  /**
   * Handles Escape, which the browser reports as `cancel`, by asking the host
   * to close a dismissible dialog. One that isn't gets it only from a browser
   * that knows no `closedby`.
   */
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (this.dismissible()) {
      this.closed.emit();
    }
    // The browser closes the dialog next. Its `close` would come too late to
    // open it again by, after what the host shows for the Escape.
    if (!event.cancelable) {
      this.closedByBrowser.update((times) => times + 1);
    }
  }

  /**
   * Asks to close a dismissible dialog on a backdrop click, which targets the
   * `<dialog>` itself rather than anything inside it, unless it keeps open
   * through one.
   */
  protected onClick(event: MouseEvent): void {
    if (
      this.dismissible() &&
      this.closesOnBackdrop() &&
      event.target === this.dialogRef().nativeElement
    ) {
      this.closed.emit();
    }
  }

  /**
   * Moves focus to the first active, focusable `fzDialogFocus` descendant in
   * document order, leaving the native dialog's default focus untouched if
   * none can take focus.
   */
  private focusInitialTarget(): void {
    if (this.focusTargets.size === 0) return;
    const ordered = [...this.focusTargets].sort((a, b) => {
      if (a.element === b.element) return 0;
      return a.element.compareDocumentPosition(b.element) &
        Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
    });
    for (const target of ordered) {
      if (!target.active() || target.element.matches(":disabled")) {
        continue;
      }
      target.element.focus();
      if (target.element.ownerDocument.activeElement === target.element) {
        return;
      }
    }
  }
}
