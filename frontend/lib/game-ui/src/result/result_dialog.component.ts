import { Component, computed, input, output } from "@angular/core";
import { isShortcut } from "@fz/core/keys";
import { DialogComponent, DialogFocusDirective } from "@fz/ui/dialog";
import { IconComponent, type IconName } from "@fz/ui/icon";

/** Names one figure on a result card, and gives its value. */
export interface ResultFigure {
  readonly term: string;
  readonly value: string;
}

/** Tells one result dialog's ids apart from another's on the same page. */
let nextResult = 0;

/** Returns a non-empty string, or null when absent or empty. */
function nonEmpty(text: string | null): string | null {
  return text !== null && text.length > 0 ? text : null;
}

/**
 * Shows an ended game or run's result in an `alertdialog` styled with
 * `fz.result-card`: an optional icon, the title, optional subtitle and accent
 * badges, a description list of `figures`, optional `[fzResultBody]` content,
 * `[fzResultActions]` buttons, and an optional corner close button.
 *
 * Backdrop clicks never dismiss the dialog so stray taps on a finished board
 * cannot close it. Initial focus lands on the heading via `fzDialogFocus`
 * rather than an action button so a Space key still held from play cannot
 * trigger a restart; a fresh, unmodified Enter press on the heading emits
 * `enter` for games that bind Enter to their primary action.
 *
 * Each action element carries `fzResultActions` so it sits directly in the
 * card's action stack; extra content between the figures and actions carries
 * `fzResultBody`. Callers can override `--fz-result-icon-color` (default
 * `--fz-warning`) and `--fz-result-figure-columns` (default 2 for 2 or 4
 * figures, else 3) on the host.
 */
@Component({
  selector: "fz-result-dialog",
  imports: [DialogComponent, DialogFocusDirective, IconComponent],
  templateUrl: "./result_dialog.component.html",
  styleUrl: "./result_dialog.component.scss",
})
export class ResultDialogComponent {
  private readonly resultId = `fz-result-${String(nextResult++)}`;

  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** The heading and accessible name of the result card. */
  readonly title = input.required<string>();

  /** Optional line shown under the title; also describes the dialog unless `description` is set. */
  readonly subtitle = input<string | null>(null);

  /** Optional accent badges shown beside the subtitle, such as "New best!". */
  readonly badges = input<readonly string[]>([]);

  /**
   * Optional description hidden from sight and reading order (`hidden`), used
   * in place of `subtitle` for `aria-describedby` when the opening announcement
   * needs more detail than the visible subtitle.
   */
  readonly description = input<string | null>(null);

  /** Optional icon drawn above the title, colored by `--fz-result-icon-color`. */
  readonly icon = input<IconName | null>(null);

  /** Key figures shown in a description list above `[fzResultBody]` and `[fzResultActions]`. */
  readonly figures = input<readonly ResultFigure[]>([]);

  /** Whether Escape dismisses the dialog; backdrop clicks never do. */
  readonly dismissible = input(true);

  /**
   * Accessible label for an optional corner close button placed after
   * `[fzResultActions]` in tab order; omitted when null or empty.
   */
  readonly closeLabel = input<string | null>(null);

  /** Emitted when the dialog asks to close, via Escape or its corner close button. */
  readonly closed = output();

  /**
   * Emitted on a fresh, unmodified Enter press while initial focus sits on the
   * heading.
   */
  readonly enter = output();

  protected readonly subtitleId = `${this.resultId}-subtitle`;
  protected readonly descriptionId = `${this.resultId}-description`;

  protected readonly subtitleText = computed(() => nonEmpty(this.subtitle()));
  protected readonly descriptionText = computed(() =>
    nonEmpty(this.description()),
  );
  protected readonly closeButtonLabel = computed(() =>
    nonEmpty(this.closeLabel()),
  );

  protected readonly hasSubtitleLine = computed(
    () => this.subtitleText() !== null || this.badges().length > 0,
  );

  protected readonly describedBy = computed(() => {
    if (this.descriptionText() !== null) return this.descriptionId;
    if (this.subtitleText() !== null) return this.subtitleId;
    return "";
  });

  protected readonly hasFigures = computed(() => this.figures().length > 0);

  protected readonly pairedFigures = computed(() => {
    const count = this.figures().length;
    return count === 2 || count === 4;
  });

  /**
   * Emits `enter` on a fresh, unmodified Enter press while the heading is
   * focused.
   *
   * Repeats are ignored so an Enter held from before the card opened does not
   * fire, and modified Enter chords are left to the browser.
   */
  protected onHeadingKeydown(event: KeyboardEvent): void {
    if (
      event.key !== "Enter" ||
      event.repeat ||
      event.shiftKey ||
      isShortcut(event)
    ) {
      return;
    }
    this.enter.emit();
  }
}
