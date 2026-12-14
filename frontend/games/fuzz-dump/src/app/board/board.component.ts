import { DOCUMENT } from "@angular/common";
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from "@angular/core";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardHostOptions,
} from "@fz/phaser/canvas";
import { type CssRect, cssRectStyle, rectAttribute } from "@fz/phaser/layout";
import { ThemeService } from "@fz/ui/theme";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import type { FuzzDumpSceneOptions } from "../../scene/fuzz_dump_scene";
import { type BoardCard, GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { BoardCardComponent } from "./board_card.component";
import { boardPalette } from "./board_palette";
import { CanvasLayoutDirective } from "./canvas_layout.directive";

/**
 * Shows the board: the canvas the scene draws on, which hears the keys and
 * the fingers while the board has the focus, a drawing of the empty board in
 * CSS until the scene has drawn, the game's line under its floor (C12), and
 * over it the game's card (Start's, Paused, or the count back into play),
 * or the canvas's own (`<fz-canvas-cards>`), that the board is still loading
 * on a slow connection, or that it couldn't be drawn.
 *
 * The board is an application to assistive technology, named for its size
 * and described by its keys, so a screen reader hands it the arrow keys
 * rather than reading with them; the canvas in it is hidden.
 */
@Component({
  selector: "app-board",
  imports: [
    BoardCardComponent,
    CanvasCardsComponent,
    CanvasLayoutDirective,
    PhaserCanvasComponent,
  ],
  host: {
    tabindex: "0",
    role: "application",
    "aria-roledescription": "game board",
    "[attr.aria-label]": "label",
    "aria-describedby": "board-keys",
    "[attr.data-board]": "boardRect()",
    "[attr.data-squares]": "squaresRect()",
    "[style.--across]": "boardSize()?.across",
    "[style.--down]": "boardSize()?.down",
    "[style.--width]": "boardSize()?.width",
    "[style.--height]": "boardSize()?.height",
    "[style.--pixel-ratio]": "pixelRatio()",
    "(pointerdown)": "takeFocus()",
  },
  templateUrl: "./board.component.html",
  styleUrl: "./board.component.scss",
})
export class BoardComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly canvas = viewChild.required(PhaserCanvasComponent);
  private readonly canvasLayout = viewChild.required(CanvasLayoutDirective);

  /** Emitted when the player asks how to play, from Start's card. */
  readonly openHelp = output();

  /**
   * The line under the floor, as the game says it, or null while it says
   * nothing; seen only, as the game says it through the announcer too.
   */
  protected readonly line = this.game.line;

  /** The board's name: the tray's size under its rim, the sky over it left out. */
  protected readonly label = `Fuzz Dump, ${COLUMNS} by ${ROWS - SKY_ROWS}`;

  /** The device pixels to a CSS pixel the canvas renders at, as the canvas was last measured, which the layout check reads. */
  protected readonly pixelRatio = computed(() =>
    this.canvasLayout().pixelRatio(),
  );

  /**
   * The whole board's size, rails and floor and all, as the scene will lay
   * it out on the canvas as last measured: in CSS pixels, for the
   * placeholder, the focus ring until the scene has drawn and the game's
   * card, and in squares, which the layout check measures it in; or null
   * before the canvas is measured.
   */
  protected readonly boardSize = computed(() => {
    const layout = this.canvasLayout().layout();
    if (!layout) return null;
    const { board, square, css } = layout;
    return {
      across: board.width / square,
      down: board.height / square,
      width: `${String(css.width)}px`,
      height: `${String(css.height)}px`,
    };
  });

  /** Where the scene last laid the board out, in CSS pixels on the canvas. */
  private readonly laidOut = signal<CssRect | null>(null);

  /** The board's rectangle, for the layout check: x, y, width and height. */
  protected readonly boardRect = computed(() => {
    const rect = this.laidOut();
    return rect && rectAttribute(rect);
  });

  /**
   * Where the sky and the tray lie, for the layout check, as the board's
   * rectangle is written, once the scene has laid the board out.
   */
  protected readonly squaresRect = computed(() => {
    const layout = this.canvasLayout().layout();
    return this.laidOut() && layout ? rectAttribute(layout.squaresCss) : null;
  });

  /**
   * Lays the focus ring around the board where the scene drew it, or at the
   * size the component gives the stylesheet until then.
   */
  protected readonly ringStyle = computed(() => {
    const rect = this.laidOut();
    return rect && cssRectStyle(rect);
  });

  /**
   * The game's card over the board, if any, and none until the scene has
   * drawn, since Play does nothing before then, nor while the canvas shows
   * its own.
   */
  protected readonly card = computed<BoardCard | null>(() =>
    this.canvas().state() === "ready" ? this.game.card() : null,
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
    motion: () => !this.settings.lessMotion(),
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

  /** Puts the focus on the board after Angular's next render, as a game begins. */
  focus(options?: FocusOptions): void {
    afterNextRender(
      () => {
        this.host.nativeElement.focus(options);
      },
      { injector: this.injector },
    );
  }

  /** Starts the game waiting for Play, or goes on with the paused one, and hands the focus back to the board. */
  protected go(): void {
    this.game.resume();
    this.host.nativeElement.focus();
  }

  /** Starts a new game, from Paused's card, asking first. */
  protected newGame(): void {
    void this.game.newGame();
  }

  /**
   * Takes the focus for a press on the board, which Phaser's pointer
   * otherwise keeps from it, so the keys work after a tap or a click.
   */
  protected takeFocus(): void {
    const board = this.host.nativeElement;
    if (!board.contains(this.document.activeElement)) {
      board.focus({ preventScroll: true });
    }
  }
}
