import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardFocus,
  boardHostOptions,
  canvasRoom,
} from "@fz/phaser/canvas";
import { GameViewportService } from "@fz/game-ui/viewport";
import { cssRectStyle, rectAttribute } from "@fz/phaser/layout";
import { ThemeService } from "@fz/ui/theme";
import type { FuzzSnoozeSceneOptions } from "../../scene/fuzz_snooze_scene";
import { type CssLayout, layoutOf } from "../../view/board/layout";
import { ART_ROLES, artPalette } from "../../view/colors/art_palette";
import { PINNED_FEEL } from "../../view/feel";
import { DEFAULT_TOUCH } from "../../view/input/touch";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";

/** The shell's own sounds, of which none is asked for yet. */
const NO_SOUNDS: readonly never[] = [];

/**
 * Shows the board: the canvas the scene draws the game on, which hears the
 * keys and the fingers while the board has the focus, a drawing of the empty
 * sky in CSS until the scene has drawn, and over it the canvas's own cards
 * (`<fz-canvas-cards>`), that the board is still loading on a slow
 * connection, or that it couldn't be drawn.
 *
 * The board is an application to assistive technology, named for the sky
 * and described by its keys, so a screen reader hands it the arrow keys
 * rather than reading with them; the canvas in it is hidden.
 *
 * Stand-in: the scene is handed the pinned feel and the first touch
 * settings, no sound of the shell's, and nowhere to put its pictures, and
 * hears no key and no finger yet.
 */
@Component({
  selector: "app-board",
  imports: [CanvasCardsComponent, PhaserCanvasComponent],
  host: {
    tabindex: "0",
    role: "application",
    "aria-roledescription": "game board",
    "aria-label": "Fuzz Snooze, the sky",
    "aria-describedby": "board-keys",
    "[attr.data-board]": "boardRect()",
    "[style.--pixel-ratio]": "pixelRatio()",
    "(pointerdown)": "boardFocus.take()",
  },
  templateUrl: "./board.component.html",
  styleUrl: "./board.component.scss",
})
export class BoardComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required(PhaserCanvasComponent);
  private readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly viewport = inject(GameViewportService);

  /** Hands the board the focus, as a game begins and for a press on it. */
  protected readonly boardFocus = boardFocus();

  /** The canvas, as the board last measured it. */
  private readonly room = canvasRoom();

  /** The device pixels to a CSS pixel the canvas renders at, as the board last measured it, or as the display has it until then, which the layout check reads. */
  protected readonly pixelRatio = this.room.pixelRatio;

  /**
   * Lays the placeholder's sky where the scene will lay its own on the
   * canvas as last measured, by the view's own numbers rather than a copy of
   * them in CSS, or nowhere before it is measured.
   */
  protected readonly placeholderStyle = computed(() => {
    const viewport = this.room.viewport();
    return viewport && cssRectStyle(layoutOf(viewport).css);
  });

  /** Where the scene last laid the sky out, in CSS pixels on the canvas. */
  private readonly laidOut = signal<CssLayout | null>(null);

  /** The sky's rectangle, for the layout check: x, y, width and height. */
  protected readonly boardRect = computed(() => {
    const layout = this.laidOut();
    return layout && rectAttribute(layout.sky);
  });

  /** Lays the focus ring and the cards over the sky where the scene drew it, or where the placeholder shows it until then. */
  protected readonly skyStyle = computed(() => {
    const layout = this.laidOut();
    return layout ? cssRectStyle(layout.sky) : this.placeholderStyle();
  });

  /**
   * The colors the game is drawn in, from the palette on the page, a new
   * object when their roles or the palette's mode change.
   */
  private readonly palette = inject(ThemeService).palette(
    ART_ROLES,
    artPalette,
  );

  /** What the scene is handed: plain functions over the board and the game. */
  private readonly sceneOptions: FuzzSnoozeSceneOptions = {
    tick: (deltaMs, steer, hear) => {
      this.game.tick(deltaMs, steer, hear);
    },
    frame: () => this.game.frame(),
    run: () => this.game.runs(),
    palette: () => this.palette(),
    feel: () => PINNED_FEEL,
    motion: () => this.viewport.allowsMotion(),
    sound: () => this.settings.settings().sound,
    shellSounds: () => NO_SOUNDS,
    touch: () => DEFAULT_TOUCH,
    held: inject(SHARED_HELD_WAYS),
    command: (command) => {
      this.game.command(command);
    },
    onLayout: (layout) => {
      this.laidOut.set(layout);
    },
    // Nothing in the shell shows a picture yet.
    onPictures: () => undefined,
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

  constructor() {
    // Nothing goes on before the scene that moves it is drawn. After
    // rendering, since the canvas's state needs the scene it is given.
    afterRenderEffect(() => {
      this.game.setDrawn(this.canvas().state() === "ready");
    });
  }

  /** Puts the focus on the board after Angular's next render, as a game begins or goes on. */
  focus(options?: FocusOptions): void {
    this.boardFocus.focus(options);
  }
}
