import { Directive, computed } from "@angular/core";
import { canvasRoom } from "@fz/phaser/canvas";
import { type BoardLayout, layoutOf } from "../../view/board/layout";

/**
 * Lays the board out, as the scene will, on the canvas of the
 * `<fz-phaser-canvas>` it sits on, as last measured, so the board's
 * placeholder and its ring take the rails' and the floor's room from the
 * view's own numbers rather than a copy of them in CSS.
 *
 * It measures the canvas element, not the board, whose padding under the
 * canvas keeps the line's room.
 */
@Directive({ selector: "[appCanvasLayout]" })
export class CanvasLayoutDirective {
  private readonly measured = canvasRoom();

  /**
   * The device pixels to a CSS pixel the canvas renders at, as last
   * measured, or as the display has it until then, which the layout check
   * reads as the ratio the placeholder was laid out at.
   */
  readonly pixelRatio = this.measured.pixelRatio;

  /** Where the scene lays the board out on the canvas as last measured, or null before it is measured. */
  readonly layout = computed<BoardLayout | null>(() => {
    const viewport = this.measured.viewport();
    return viewport && layoutOf(viewport);
  });
}
