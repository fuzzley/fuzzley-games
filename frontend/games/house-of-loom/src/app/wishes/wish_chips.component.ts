import { Component, computed, input } from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import type { Wishes } from "../../rules/judge/judged";
import { type ChipWish, chipWords } from "./chip_wish";

/**
 * Names a chip's mark: a filled disc with a check where its wish is
 * granted, an empty ring where it isn't, and a ring with a question mark
 * where its wish is a secret not granted.
 */
type ChipMark = "granted" | "open" | "secret";

/** Describes a chip as the list shows it: its words, its mark, and what a screen reader hears of its state. */
interface ShownChip {
  readonly words: string;
  readonly mark: ChipMark;
  readonly state: string;
}

/**
 * Shows a visit's 3 wishes as chips, in their order, each its mark then
 * its words: a granted wish with a check on a filled mark, its words
 * bolder; one not granted with an empty ring; and a secret wish not granted
 * reading "A secret wish", by a ring with a question mark, until it is
 * granted. A screen reader hears each chip's words, then whether its wish
 * is granted, so its state is never told by its color.
 *
 * It says nothing as a wish is granted or broken: a tap the game hears does
 * that, and the game says its own words for the tap and
 * `wishTurnWords()`'s for the wishes in one announcement, through the
 * announcer.
 *
 * Its words take the size of the text around it. A granted mark fills with
 * `--wish-granted` and its check with `--wish-on-granted`, which a
 * game may set around it, and which are otherwise the accent and the words
 * on it.
 */
@Component({
  selector: "app-wish-chips",
  imports: [IconComponent],
  templateUrl: "./wish_chips.component.html",
  styleUrl: "./wish_chips.component.scss",
})
export class WishChipsComponent {
  /** The visit's wishes, in their order. */
  readonly wishes = input.required<Wishes<ChipWish>>();

  /** Whether each wish is granted, in the same order, as `Judged` has it. */
  readonly granted = input.required<Wishes<boolean>>();

  protected readonly chips = computed<readonly ShownChip[]>(() => {
    const granted = this.granted();
    return this.wishes().map((wish, at) => {
      const isGranted = granted[at] === true;
      return {
        words: chipWords(wish, isGranted),
        mark: markOf(wish, isGranted),
        state: isGranted ? ", granted" : ", not granted",
      };
    });
  });
}

/** Returns the mark a wish's chip shows. */
function markOf(wish: ChipWish, granted: boolean): ChipMark {
  if (granted) return "granted";
  return wish.secret === true ? "secret" : "open";
}
