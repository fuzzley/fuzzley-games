import {
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardHostOptions,
  canvasCardOf,
  canvasRoom,
} from "@fz/phaser/canvas";
import { type CssRect, cssRectStyle, rectAttribute } from "@fz/phaser/layout";
import { ThemeService } from "@fz/ui/theme";
import { SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";
import type { FuzzSnoozeSceneOptions } from "../../scene/fuzz_snooze_scene";
import { SKY_ROLES, skyPalette } from "../../view/colors/palette";

/**
 * Shows the board: the canvas the scene draws the empty sky on, a drawing
 * of it in CSS until the scene has drawn, and over it the card that says there
 * is nothing to play yet, or the canvas's own (`<fz-canvas-cards>`), that
 * the board is still loading on a slow connection, or that it couldn't be
 * drawn.
 *
 * The board is a figure to assistive technology, named for the game; the
 * canvas in it is hidden, and the card says what there is to say.
 */
@Component({
  selector: "app-board",
  imports: [CanvasCardsComponent, PhaserCanvasComponent],
  host: {
    role: "figure",
    "aria-label": "Fuzz Snooze",
    "[attr.data-board]": "boardRect()",
    "[style.--across]": "across",
    "[style.--down]": "down",
    "[style.--pixel-ratio]": "pixelRatio()",
  },
  templateUrl: "./board.component.html",
  styleUrl: "./board.component.scss",
})
export class BoardComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required(PhaserCanvasComponent);

  protected readonly across = SKY_WIDTH;
  protected readonly down = SKY_HEIGHT;

  /**
   * The device pixels to a CSS pixel the canvas renders at, as the board
   * last measured it, or as the display has it until then, so the
   * placeholder sizes the sky in whole device pixels as the scene does.
   */
  protected readonly pixelRatio = canvasRoom().pixelRatio;

  /** Where the scene last laid the sky out, in CSS pixels on the canvas. */
  private readonly laidOut = signal<CssRect | null>(null);

  /** The sky's rectangle, for the layout check: x, y, width and height. */
  protected readonly boardRect = computed(() => {
    const rect = this.laidOut();
    return rect && rectAttribute(rect);
  });

  /**
   * Lays the focus ring around the sky where the scene drew it, or where the
   * stylesheet works it out until then.
   */
  protected readonly ringStyle = computed(() => {
    const rect = this.laidOut();
    return rect && cssRectStyle(rect);
  });

  /** Whether the canvas shows a card of its own, in place of the board's. */
  protected readonly canvasCard = computed(
    () => canvasCardOf(this.canvas()) !== null,
  );

  /**
   * The sky's colors, from the palette on the page, a new object when the
   * sky's roles or the palette's mode change.
   */
  private readonly palette = inject(ThemeService).palette(
    SKY_ROLES,
    skyPalette,
  );

  /** What the scene is handed: plain functions over the board. */
  private readonly sceneOptions: FuzzSnoozeSceneOptions = {
    palette: () => this.palette(),
    onLayout: (sky) => {
      this.laidOut.set(sky);
    },
  };

  /**
   * Loads the scene, and Phaser with it, only once the canvas asks, so the
   * shell paints first.
   */
  protected readonly scene: SceneSource = async () => {
    const { makeFuzzSnoozeScene } =
      await import("../../scene/fuzz_snooze_scene");
    return makeFuzzSnoozeScene(this.sceneOptions);
  };

  protected readonly hostOptions = boardHostOptions(
    "Fuzz Snooze",
    this.host.nativeElement,
  );
}
