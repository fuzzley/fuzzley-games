import { Component, computed, input } from "@angular/core";
import type { FuzzballFace } from "@fz/style/fuzzball";
import { FuzzballComponent } from "@fz/ui/fuzzball";
import type { Row } from "../../provider/rows";

/**
 * Draws a row's fuzzball, in the row's hue, with what it holds or looks at
 * behind it: a huddle of three for the Originals, cards for Solitaire,
 * blocks for Puzzles and speed lines for Arcade. For no row, as atop a tag's
 * page, it draws the plain fuzzball in the accent.
 *
 * It is decoration, hidden from assistive technology and the pointer, and
 * square, as wide as it is given; its props and huddle reach past that
 * square, so what holds it leaves them room.
 */
@Component({
  selector: "app-row-mascot",
  imports: [FuzzballComponent],
  templateUrl: "./row_mascot.component.html",
  styleUrl: "./row_mascot.component.scss",
  host: { "aria-hidden": "true", "[attr.data-hue]": "row()?.hue" },
})
export class RowMascotComponent {
  readonly row = input.required<Row | null>();

  /** Whether two smaller fuzzballs huddle beside it, as the Originals' do. */
  protected readonly huddled = computed(() => this.row()?.id === "originals");

  /** Its face: Puzzles' looks up at its blocks, and the rest rest. */
  protected readonly face = computed((): FuzzballFace =>
    this.row()?.id === "puzzles" ? "plead" : "rest",
  );
}
