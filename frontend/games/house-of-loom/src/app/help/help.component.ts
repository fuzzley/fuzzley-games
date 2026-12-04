import { Component, input, output } from "@angular/core";
import { HelpDialogComponent } from "@fz/game-ui/help_dialog";
import { IconComponent } from "@fz/ui/icon";
import { STYLE_IDS } from "../../rules/catalog/styles";
import type { StyleMark } from "../shelves/shelf.component";
import { styleMarkOf } from "../shelves/shelf_tiles";

/** Each of the 8 styles as How to play lists it: its mark, as a tile shows it, beside its word. */
const STYLES: readonly StyleMark[] = STYLE_IDS.map(styleMarkOf);

/**
 * Shows How to play: the design's 4 paragraphs, putting a thing on and
 * taking it off, charging the fur, decorating a room and a visit's wishes;
 * then the controls, by touch, by mouse and by keys; then the styles, each
 * by its mark and its word.
 */
@Component({
  selector: "app-help",
  imports: [HelpDialogComponent, IconComponent],
  templateUrl: "./help.component.html",
  styleUrl: "./help.component.scss",
})
export class HelpComponent {
  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the dialog asks to close. */
  readonly closed = output();

  protected readonly styles = STYLES;
}
