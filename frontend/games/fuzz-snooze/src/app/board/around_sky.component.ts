import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input } from "@angular/core";
import { cssRectStyle } from "@fz/phaser/layout";
import type { ShellParts } from "../../view/board/layout";
import type { TouchWay } from "../../view/input/touch";
import { LineComponent } from "../line/line.component";
import { ReadoutsComponent } from "../readouts/readouts.component";
import type { ShownField } from "./shown_field";

/** Lays a part where its rectangle is, as its styles. */
type PartStyle = ReturnType<typeof cssRectStyle>;

/** Describes the parts as they are laid, each by its name in the layout. */
type LaidParts =
  | {
      readonly arrangement: "stacked";
      readonly readouts: PartStyle;
      readonly line: PartStyle;
    }
  | { readonly arrangement: "beside"; readonly left: PartStyle };

/**
 * Lays what stands around the sky where the board has room for it: the
 * readouts and the line, over the sky and under it, or beside it.
 *
 * It lets a finger through to the board, so one slides you from anywhere.
 */
@Component({
  selector: "app-around-sky",
  imports: [LineComponent, NgTemplateOutlet, ReadoutsComponent],
  templateUrl: "./around_sky.component.html",
  styleUrl: "./around_sky.component.scss",
})
export class AroundSkyComponent {
  /** Where each part lies on the stage. */
  readonly layout = input.required<ShellParts>();

  /** The game as it is shown. */
  readonly shown = input.required<ShownField>();

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** Whether the game takes what the player steers by. */
  readonly inPlay = input.required<boolean>();

  protected readonly parts = computed<LaidParts>(() => {
    const layout = this.layout();
    return layout.arrangement === "stacked"
      ? {
          arrangement: "stacked",
          readouts: cssRectStyle(layout.readouts),
          line: cssRectStyle(layout.line),
        }
      : {
          arrangement: "beside",
          left: cssRectStyle(layout.left),
        };
  });
}
