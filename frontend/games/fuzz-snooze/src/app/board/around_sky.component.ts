import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject, input, output } from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import { PANEL_WIDTH_CSS_PX, cssRectStyle } from "@fz/phaser/layout";
import type { ShellParts } from "../../view/board/layout";
import type { TouchWay } from "../../view/input/touch";
import { JoltComponent } from "../controls/jolt.component";
import { KeysComponent } from "../controls/keys.component";
import { StripComponent } from "../controls/strip.component";
import { LineComponent } from "../line/line.component";
import type { Prompt } from "../line/prompt";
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
      readonly strip: PartStyle;
    }
  | {
      readonly arrangement: "beside";
      readonly left: PartStyle;
      readonly right: PartStyle;
    };

/**
 * Lays what stands around the sky where the board has room for it: the
 * readouts, the line, the strip for a thumb, Jolt and the keys, over the sky
 * and under it, or on either side.
 *
 * It lets a finger through to the board, all but its buttons, so one slides
 * you from anywhere.
 */
@Component({
  selector: "app-around-sky",
  imports: [
    JoltComponent,
    KeysComponent,
    LineComponent,
    NgTemplateOutlet,
    ReadoutsComponent,
    StripComponent,
  ],
  templateUrl: "./around_sky.component.html",
  styleUrl: "./around_sky.component.scss",
})
export class AroundSkyComponent {
  private readonly viewport = inject(GameViewportService);

  /** Where each part lies on the stage. */
  readonly layout = input.required<ShellParts>();

  /** The game as it is shown. */
  readonly shown = input.required<ShownField>();

  /** What asks for the player's next move, or null while the game goes on. */
  readonly prompt = input.required<Prompt | null>();

  /** The best score kept at the speed played at, this game's among them once it has ended, or null while there is none. */
  readonly best = input.required<number | null>();

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** Whether the game takes what the player steers by. */
  readonly inPlay = input.required<boolean>();

  /** Emits after a press on a button with a finger or a mouse, for the board to take the focus. */
  readonly handBack = output();

  protected readonly parts = computed<LaidParts>(() => {
    const layout = this.layout();
    return layout.arrangement === "stacked"
      ? {
          arrangement: "stacked",
          readouts: cssRectStyle(layout.readouts),
          line: cssRectStyle(layout.line),
          strip: cssRectStyle(layout.strip),
        }
      : {
          arrangement: "beside",
          left: cssRectStyle(layout.left),
          right: cssRectStyle(layout.right),
        };
  });

  /** Whether the strip has a place beside the sky, as only its buttons do: a finger slides you from anywhere there. */
  protected readonly stripBeside = computed(() => this.way() === "buttons");

  /** Whether the keys are listed: at the right of the sky, where there is room for a panel and a player is likely to have keys. */
  protected readonly keysListed = computed(() => {
    const layout = this.layout();
    return (
      layout.arrangement === "beside" &&
      layout.right.width >= PANEL_WIDTH_CSS_PX.least &&
      !this.viewport.isCompact() &&
      !this.viewport.isTouchScreen()
    );
  });
}
