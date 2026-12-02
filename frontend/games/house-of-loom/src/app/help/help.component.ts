import { Component, input, output } from "@angular/core";
import { HelpDialogComponent } from "@fz/game-ui/help_dialog";

/**
 * Shows How to play: the design's first two lines, putting a thing on and
 * taking it off, and charging the fur; then the controls, by touch, by
 * mouse and by keys.
 */
@Component({
  selector: "app-help",
  imports: [HelpDialogComponent],
  templateUrl: "./help.component.html",
  styleUrl: "./help.component.scss",
})
export class HelpComponent {
  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the dialog asks to close. */
  readonly closed = output();
}
