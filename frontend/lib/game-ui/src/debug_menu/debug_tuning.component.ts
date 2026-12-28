import { DOCUMENT } from "@angular/common";
import {
  Component,
  type Signal,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from "@angular/core";
import type { TuningSlider } from "@fz/core/tuning";

/**
 * Describes the numbers a debug menu tunes, as `createTuning()` returns
 * them: those in use, each slider's among them, and how the menu changes
 * them.
 */
export interface SliderTuning<
  Id extends string,
  T extends Readonly<Record<Id, number>>,
> {
  /** The numbers in use. */
  readonly tuning: Signal<T>;
  /** Tunes one number, as its slider says. */
  tune(id: Id, value: number): void;
  /** Puts every number back to the game's own. */
  reset(): void;
}

/** What the menu says once Copy the numbers has tried the clipboard. */
const COPY_WORDS = {
  copied: "Copied the numbers.",
  failed: "The browser kept the clipboard shut: the lines are below.",
} as const;

/** Says how the last Copy the numbers went. */
type CopyOutcome = keyof typeof COPY_WORDS;

/** Tells one menu's ids apart from another's on the same page. */
let nextMenu = 0;

/**
 * Shows a game's debug menu, in its settings drawer: a slider for each
 * number it tunes, with what it comes to where the game says, what the game
 * projects for controls of its own, Reset the numbers, and Copy the
 * numbers, the lines of code they would replace, which it shows instead
 * where the browser keeps the clipboard shut, as a phone reaching a dev
 * server over plain HTTP does.
 *
 * It holds no numbers: the game hands it its tuning, the sliders over it,
 * and how each number and the lines are written.
 */
@Component({
  selector: "fz-debug-tuning",
  templateUrl: "./debug_tuning.component.html",
  styleUrl: "./debug_tuning.component.scss",
})
export class DebugTuningComponent<
  Id extends string = string,
  T extends Readonly<Record<Id, number>> = Readonly<Record<Id, number>>,
> {
  private readonly document = inject(DOCUMENT);
  private readonly menuId = `fz-debug-${String(nextMenu++)}`;

  /** The numbers the menu tunes, as `createTuning()` returns them. */
  readonly tuning = input.required<SliderTuning<Id, T>>();

  /** The sliders, in order, each over the number its id names. */
  readonly sliders = input.required<readonly TuningSlider<Id>[]>();

  /** Writes a number in its unit, such as "×1.25", shown beside its slider and said by a screen reader. */
  readonly formatValue = input.required<(id: Id, value: number) => string>();

  /** Writes the numbers in use as the lines of code they would replace, which Copy the numbers copies. */
  readonly formatLines = input.required<(tuned: T) => string>();

  /** Says what a number comes to, shown beneath its slider as its description, or undefined where there is nothing to say. */
  readonly formatDescription = input<
    ((id: Id, value: number) => string | undefined) | null
  >(null);

  protected readonly headingId = `${this.menuId}-heading`;

  /**
   * The sliders, each at the number in use and read in its unit, with its
   * input's id, its description and that one's id, which is null where it has
   * none.
   *
   * Each kind of id has a word of its own after the menu's, so no slider's id
   * can make one the menu already gave: a slider named `heading`, or one
   * named after another's description.
   */
  protected readonly shown = computed(() => {
    const tuned = this.tuning().tuning();
    const formatValue = this.formatValue();
    const formatDescription = this.formatDescription();
    return this.sliders().map((slider) => {
      const { id } = slider;
      const value = tuned[id];
      const description = formatDescription?.(id, value);
      return {
        ...slider,
        value,
        valueText: formatValue(id, value),
        inputId: `${this.menuId}-slider-${id}`,
        description,
        descriptionId:
          description === undefined ? null : `${this.menuId}-description-${id}`,
      };
    });
  });

  /** The numbers in use as the lines of code they would replace. */
  protected readonly lines = computed(() =>
    this.formatLines()(this.tuning().tuning()),
  );

  /**
   * How the last Copy went, forgotten once the lines move on from one that
   * worked, as the clipboard holds the old ones; where one failed, the lines
   * shown are the ones in use, so it stays.
   */
  private readonly copied = linkedSignal<string, CopyOutcome | null>({
    source: this.lines,
    computation: (_, previous) =>
      previous?.value === "failed" ? "failed" : null,
  });

  /** What the menu says of the last Copy, or nothing. */
  protected readonly copyWords = computed(() => {
    const copied = this.copied();
    return copied === null ? "" : COPY_WORDS[copied];
  });

  /**
   * Whether the lines show beneath, as a failed Copy opens them and the
   * player opens or shuts them.
   */
  protected readonly linesShown = signal(false);

  /** Tunes a number, as its slider says. */
  protected tune(id: Id, value: number): void {
    this.tuning().tune(id, value);
  }

  /** Puts every number back to the game's own. */
  protected resetNumbers(): void {
    this.tuning().reset();
  }

  /** Puts the lines on the clipboard, and says whether they got there. */
  protected async copyNumbers(): Promise<void> {
    // A page reached over plain HTTP, as a phone reaches a dev server, has none.
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      this.copyFailed();
      return;
    }
    try {
      await clipboard.writeText(this.lines());
      this.copied.set("copied");
    } catch {
      this.copyFailed();
    }
  }

  /** Says the browser kept the clipboard shut, and shows the lines to copy by hand. */
  private copyFailed(): void {
    this.copied.set("failed");
    this.linesShown.set(true);
  }
}
