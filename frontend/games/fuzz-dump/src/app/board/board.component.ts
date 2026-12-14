import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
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
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import type { FuzzDumpSceneOptions } from "../../scene/fuzz_dump_scene";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { boardPalette } from "./board_palette";

/**
 * Shows the board: the canvas the scene draws the empty tray on, a drawing
 * of it in CSS until the scene has drawn, and over it the card that says the
 * game is still being built, or the canvas's own (`<fz-canvas-cards>`), that
 * the board is still loading on a slow connection, or that it couldn't be
 * drawn.
 *
 * The board is a figure to assistive technology, named for its size; the
 * canvas in it is hidden, and the card says what there is to say.
 */
@Component({
  selector: "app-board",
  imports: [CanvasCardsComponent, PhaserCanvasComponent],
  host: {
    role: "figure",
    "[attr.aria-label]": "label",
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
  private readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly viewport = inject(GameViewportService);
  private readonly canvas = viewChild.required(PhaserCanvasComponent);

  protected readonly across = COLUMNS;
  protected readonly down = ROWS;
  protected readonly label = `Fuzz Dump, ${COLUMNS} by ${ROWS}`;

  /**
   * The device pixels to a CSS pixel the canvas renders at, as the board
   * last measured it, or as the display has it until then, so the
   * placeholder sizes its squares in whole device pixels as the scene does.
   */
  protected readonly pixelRatio = canvasRoom().pixelRatio;

  /** Where the scene last laid the board out, in CSS pixels on the canvas. */
  private readonly laidOut = signal<CssRect | null>(null);

  /** The board's rectangle, for the layout check: x, y, width and height. */
  protected readonly boardRect = computed(() => {
    const rect = this.laidOut();
    return rect && rectAttribute(rect);
  });

  /**
   * Lays the focus ring around the board where the scene drew it, or where
   * the stylesheet works it out until then.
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
   * The board's colors, from the palette on the page, a new object when the
   * board's roles change.
   */
  private readonly palette = boardPalette(inject(ThemeService));

  /** What the scene is handed: plain functions over the game. */
  private readonly sceneOptions: FuzzDumpSceneOptions = {
    tick: (deltaMs, hear) => {
      this.game.tick(deltaMs, hear);
    },
    run: () => this.game.runs(),
    shown: () => this.game.shown(),
    playMs: () => this.game.playMs(),
    palette: () => this.palette(),
    motion: () => this.viewport.allowsMotion(),
    sound: () => this.settings.settings().sound,
    onLayout: (board) => {
      this.laidOut.set(board);
    },
    command: (command) => {
      this.game.command(command);
    },
  };

  /**
   * Loads the scene, and Phaser with it, only once the canvas asks, so the
   * shell paints first.
   */
  protected readonly scene: SceneSource = async () => {
    const { makeFuzzDumpScene } = await import("../../scene/fuzz_dump_scene");
    return makeFuzzDumpScene(this.sceneOptions);
  };

  protected readonly hostOptions = boardHostOptions(
    "Fuzz Dump",
    this.host.nativeElement,
  );

  constructor() {
    // A game can't start, or go on, before the scene that moves it is drawn.
    // After rendering, since the canvas's state needs the scene it is given.
    afterRenderEffect(() => {
      this.game.setDrawn(this.canvas().state() === "ready");
    });
  }
}
