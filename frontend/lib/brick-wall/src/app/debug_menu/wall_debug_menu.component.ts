import { Component, computed, input, output } from "@angular/core";
import type { TuningSlider } from "@fz/core/tuning";
import { BugReportLoaderComponent } from "@fz/game-ui/bug_report";
import {
  DebugTuningComponent,
  type ShownSlider,
  type SliderMove,
} from "@fz/game-ui/debug_menu";
import { DEPTHS } from "../../rules/field";
import type { WallDebugService } from "../debug_service";

/** Default status text while a rule number has moved off the shipped value. */
const DEFAULT_STALE = "Certificates are stale while rule numbers are changed.";

/** Status text while the game under way won't save records. */
const NO_RECORDS = "This game won't save records.";

/** Value for the depth select option that restores the room's own depth. */
const ROOM = "room";

/** Tells one wall debug menu's element ids apart from another's on the same page. */
let nextMenu = 0;

/** Describes one playable line control in a wall game's debug menu, such as a certificate. */
export interface DebugLineOffer {
  /** Stable id for tracking and associating the button with its description. */
  readonly id: string;
  /** Button label shown while the line is offered, such as "Play the certificate". */
  readonly label: string;
  /** Whether the line is offered, which shows its button. */
  readonly available: boolean;
  /** What playing the line does, or that none holds the level in play on the field's depth. */
  readonly description: string;
  /** Starts playing the line when the player presses its button. */
  readonly play: () => unknown;
}

/**
 * Shows a wall game's debug menu over `<fz-debug-tuning>`: sliders built from
 * the game's `TuningSlider` list and formatters, stale/off-record status, the
 * board depth selector, Unlock every level, any data-driven playable line
 * offers (`lines`), and `<fz-bug-report-loader>`.
 *
 * Designed to sit inside a game's lazy debug-menu component loaded through
 * `@fz/game-ui/debug_menu`'s `onDemandDebugMenu()`.
 */
@Component({
  selector: "fz-wall-debug-menu",
  imports: [BugReportLoaderComponent, DebugTuningComponent],
  templateUrl: "./wall_debug_menu.component.html",
  styleUrl: "./wall_debug_menu.component.scss",
})
export class WallDebugMenuComponent<Id extends string = string> {
  private readonly menuId = `fz-wall-debug-${String(nextMenu++)}`;

  /** The game's debug service holding tuning, depth, open levels and record status. */
  readonly debug =
    input.required<WallDebugService<Readonly<Record<Id, number>>>>();

  /** The sliders to show, in order, each keyed by a tuned number's id. */
  readonly sliders = input.required<readonly TuningSlider<Id>[]>();

  /** Formats a tuned number in its unit beside its slider and for assistive technology. */
  readonly formatValue = input.required<(id: Id, value: number) => string>();

  /** Formats the current tuning as the code lines Copy the numbers copies. */
  readonly formatLines =
    input.required<(tuned: Readonly<Record<Id, number>>) => string>();

  /** Optional description formatter shown beneath a slider when it returns text. */
  readonly formatDescription = input<
    ((id: Id, value: number) => string | undefined) | null
  >(null);

  /** Status sentence shown while `debug().certificatesStale()` holds. */
  readonly staleWords = input(DEFAULT_STALE);

  /** Playable line offers shown below Unlock every level, such as a certificate or rally line. */
  readonly lines = input<readonly DebugLineOffer[]>([]);

  /** Emitted when a playable line button is pressed, so the drawer can close as the line plays. */
  readonly playLine = output();

  /** Emitted once `<fz-bug-report-loader>` puts a reported state in play. */
  readonly loaded = output();

  protected readonly depthId = `${this.menuId}-depth`;
  protected readonly depthDescId = `${this.menuId}-depth-desc`;
  protected readonly everyLevelId = `${this.menuId}-every-level`;
  protected readonly everyLevelDescId = `${this.menuId}-every-level-desc`;

  /** The sliders, each paired with its current value, formatted text and optional description. */
  protected readonly shownSliders = computed<readonly ShownSlider<Id>[]>(() => {
    const tuned = this.debug().tuning.tuning();
    const formatValue = this.formatValue();
    const formatDescription = this.formatDescription();
    return this.sliders().map((slider) => {
      const value = tuned[slider.id];
      const description = formatDescription?.(slider.id, value);
      return {
        ...slider,
        value,
        valueText: formatValue(slider.id, value),
        ...(description === undefined ? {} : { description }),
      };
    });
  });

  /** The current tuning formatted as code lines for Copy the numbers. */
  protected readonly copyLines = computed(() =>
    this.formatLines()(this.debug().tuning.tuning()),
  );

  /** Status text naming stale certificates and off-record runs, or empty when neither holds. */
  protected readonly status = computed(() => {
    const debug = this.debug();
    return [
      ...(debug.certificatesStale() ? [this.staleWords()] : []),
      ...(debug.runOffRecord() ? [NO_RECORDS] : []),
    ].join(" ");
  });

  /** Depth options, the room's own first, each marked with whether it is selected. */
  protected readonly depths = computed(() => {
    const depth = this.debug().depth();
    return [
      { value: ROOM, name: "Window", chosen: depth === null },
      ...DEPTHS.map((each) => ({
        value: String(each),
        name: `${String(each)} rows`,
        chosen: each === depth,
      })),
    ];
  });

  /** Whether every level is open, for the checkbox. */
  protected readonly everyLevelOpen = computed(() =>
    this.debug().everyLevelOpen(),
  );

  /** Playable line offers paired with unique description element ids. */
  protected readonly lineViews = computed(() =>
    this.lines().map((line) => ({
      ...line,
      descriptionId: `${this.menuId}-line-${line.id}-desc`,
    })),
  );

  /** Tunes one number on the debug service. */
  protected tune({ id, value }: SliderMove<Id>): void {
    this.debug().tuning.tune(id, value);
  }

  /** Resets every tuned number to the game's default. */
  protected resetNumbers(): void {
    this.debug().tuning.reset();
  }

  /** Applies the selected depth option, or restores the room's depth. */
  protected chooseDepth(value: string): void {
    this.debug().setDepth(value === ROOM ? null : Number(value));
  }

  /** Toggles whether every level is open in the Levels dialog. */
  protected openEveryLevel(open: boolean): void {
    this.debug().openEveryLevel(open);
  }

  /** Plays an offered line and tells the drawer to close. */
  protected runLine(line: DebugLineOffer): void {
    this.playLine.emit();
    line.play();
  }
}
