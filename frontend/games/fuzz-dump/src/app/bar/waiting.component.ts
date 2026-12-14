import { Component, computed, input } from "@angular/core";
import type { WaitingCounts } from "../../rules/crowd/counts";
import { crowdWords } from "./shape_names";

/**
 * Shows Waiting: how many clumps of each shape are still to come, never
 * which comes next (C11), in the bar where it has room and under the board
 * where it hasn't.
 *
 * It is a picture to assistive technology, named for the counts: "Waiting:
 * 2 sticks of 3, 1 elbow, 1 square".
 *
 * Stand-in (U3): the crowd shows in words, where its pictures will.
 */
@Component({
  selector: "app-waiting",
  host: {
    role: "img",
    "[attr.aria-label]": "label()",
  },
  templateUrl: "./waiting.component.html",
  styleUrl: "./waiting.component.scss",
})
export class WaitingComponent {
  /** How many of each shape are still to come. */
  readonly counts = input.required<WaitingCounts>();

  /** The counts in words, in the shapes' fixed order. */
  protected readonly words = computed(() => crowdWords(this.counts()));

  protected readonly label = computed(() => `Waiting: ${this.words()}`);
}
