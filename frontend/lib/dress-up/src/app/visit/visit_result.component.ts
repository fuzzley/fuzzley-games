import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from "@angular/core";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { MOST_STARS, type Wishes } from "../../rules/wishes";
import type { ChipWish } from "../wishes/chip_wish";
import { WishChipsComponent } from "../wishes/wish_chips.component";
import type { CardButton } from "./card_button";
import type { SheetSide } from "./sheet";

/** Describes the gift a visit's result shows: its picture, the mark in its corner, its name, whether it is new, and the thanks said over it. */
export interface ResultGift {
  /** The link its picture shows from, which its name beside it says. */
  readonly picture: string;
  /** The link of the mark in the gift's corner, such as its maker's face. */
  readonly mark: string;
  readonly name: string;
  /** Whether the player is given it now, read "New:", or has it already, read "Yours:". */
  readonly isNew: boolean;
  /** What is said over it, such as the visitor's thanks. */
  readonly thanks: string;
}

/** Describes a star of the result as it shows: lit, or not yet. */
interface ShownStar {
  readonly lit: boolean;
  readonly icon: IconName;
}

/** Describes the gift as the result shows it, its name read "New: Rose" or "Yours: Rose". */
interface ShownGift extends ResultGift {
  readonly label: string;
}

/** Tells one result's ids apart from another's on the same page. */
let nextResult = 0;

/**
 * Shows the sheet a visit ends with, rising from the foot of the window
 * and leaving the stage above it in view: the line over its title, the
 * title by how many wishes are granted ("3 wishes granted!" to "No wishes
 * granted"), a star for each, lit as `lit` counts them, the wishes as
 * chips, a hint at a secret wish not granted, the gift where one shows,
 * and the game's buttons.
 *
 * Its stars light one at a time as the game raises `lit` while its moment
 * plays, each as the cue it lights with passes; a game that plays none
 * leaves `lit` at its default, which lights every star earned at once. The
 * row of stars is hidden from a screen reader, which hears the title.
 *
 * Its words are the game's, but the title, the hint's "A hint:", and the
 * gift's "New:" or "Yours:". It is a modal `<fz-dialog>` with the page
 * behind it in sight, named by its title and described by its line, the
 * hint and the gift, so a screen reader hears what was won; a gift that
 * shows once it is open, as one off the loom does, is said, its name and
 * the thanks, from a live region of its own. A button pressed hands on its
 * action through `pressed`, for the game to do and close the sheet; Esc
 * emits `closed`; a click beside it does nothing, as the stage is still in
 * sight.
 */
@Component({
  selector: "fz-visit-result",
  imports: [
    AnnouncerComponent,
    DialogComponent,
    IconComponent,
    WishChipsComponent,
  ],
  templateUrl: "./visit_result.component.html",
  styleUrl: "./visit_result.component.scss",
})
export class VisitResultComponent<A extends string> {
  /** Whether the sheet is showing. */
  readonly open = input.required<boolean>();

  /** The line over the title, such as "Request 21: Guess what I like". */
  readonly line = input.required<string>();

  /** The visit's wishes, in their order. */
  readonly wishes = input.required<Wishes<ChipWish>>();

  /** Whether each wish is granted, as `Judged` has it, which gives the title and the stars. */
  readonly granted = input.required<Wishes<boolean>>();

  /** How many of the stars earned are lit: each of them unless the game counts them up. */
  readonly lit = input<number>(MOST_STARS);

  /** The gift the result shows, or null where it shows none. */
  readonly gift = input<ResultGift | null>(null);

  /** The sheet's buttons, in the order they stand. */
  readonly buttons = input.required<readonly CardButton<A>[]>();

  /** Where the sheet stands at the foot of the window, as the game's layout leaves the stage in view. */
  readonly side = input<SheetSide>("middle");

  /** Emits the action of the button pressed. */
  readonly pressed = output<A>();

  /** Emitted as Esc is pressed. */
  readonly closed = output();

  private readonly resultId = `fz-visit-result-${String(nextResult++)}`;

  protected readonly lineId = `${this.resultId}-line`;
  protected readonly hintId = `${this.resultId}-hint`;
  protected readonly giftId = `${this.resultId}-gift`;

  /** How many wishes are granted: the stars earned. */
  private readonly earned = computed(
    () => this.granted().filter(Boolean).length,
  );

  /** The title, by how many wishes are granted. */
  protected readonly title = computed(() =>
    titleOf(this.earned(), this.granted().length),
  );

  protected readonly stars = computed<readonly ShownStar[]>(() => {
    const lit = Math.min(this.lit(), this.earned());
    return this.granted().map((_, at) => ({
      lit: at < lit,
      icon: at < lit ? "star" : "star-outline",
    }));
  });

  /** The hint at the first secret wish not granted, or null where none is. */
  protected readonly hint = computed(() => {
    const granted = this.granted();
    const untold = this.wishes().find(
      (wish, at) => wish.secret === true && !granted[at],
    );
    return untold?.secret === true ? `A hint: "${untold.hint}"` : null;
  });

  /** The gift shown, its name read "New: Rose" or "Yours: Rose", or null where none shows. */
  protected readonly shownGift = computed<ShownGift | null>(() => {
    const gift = this.gift();
    return (
      gift && {
        ...gift,
        label: `${gift.isNew ? "New" : "Yours"}: ${gift.name}`,
      }
    );
  });

  /** The ids of what describes the sheet: its line, then the hint and the gift, where each shows. */
  protected readonly describedBy = computed(() =>
    [
      this.lineId,
      ...(this.hint() === null ? [] : [this.hintId]),
      ...(this.shownGift() === null ? [] : [this.giftId]),
    ].join(" "),
  );

  constructor() {
    const announcer = inject(AnnouncerService);
    // Whether the sheet is open with no gift: one shown next is said, where
    // one shown as the sheet opens is in the description read with it.
    let openBare = false;
    effect(() => {
      const open = this.open();
      const gift = this.shownGift();
      if (open && gift !== null && openBare) {
        untracked(() => {
          announcer.say(`${gift.label}. ${gift.thanks}`);
        });
      }
      openBare = open && gift === null;
    });
  }
}

/** Returns a result's title by how many of its wishes are granted. */
function titleOf(granted: number, wishes: number): string {
  if (granted === 0) return "No wishes granted";
  if (granted === wishes) return `${String(granted)} wishes granted!`;
  return `${String(granted)} ${granted === 1 ? "wish" : "wishes"} granted`;
}
