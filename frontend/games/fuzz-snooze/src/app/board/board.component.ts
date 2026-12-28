import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardFocus,
  boardHostOptions,
  canvasRoom,
  settledPictures,
} from "@fz/phaser/canvas";
import { cssRectStyle, rectAttribute } from "@fz/phaser/layout";
import { AnnouncerService } from "@fz/ui/announcer";
import { ThemeService } from "@fz/ui/theme";
import { STILL } from "../../rules/you/steer";
import type { FuzzSnoozeSceneOptions } from "../../scene/fuzz_snooze_scene";
import type { Pictures } from "../../view/art/pictures";
import { type CssLayout, cssLayoutOf, layoutOf } from "../../view/board/layout";
import { ART_ROLES, artPalette } from "../../view/colors/art_palette";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { TuningService } from "../debug/tuning.service";
import { type Prompt, promptFor } from "../line/prompt";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { type BoardCard, BoardCardComponent } from "./board_card.component";
import { type ShownField, showAlike, shownField } from "./shown_field";

/**
 * Shows the board: the canvas the scene draws the game on, which hears the
 * keys and the fingers while the board has the focus, a drawing of the empty
 * sky in CSS until the scene has drawn, and over it the game's card (the one
 * it starts from, or Paused), or the canvas's own (`<fz-canvas-cards>`), that
 * the board is still loading on a slow connection, or that it couldn't be
 * drawn.
 *
 * Nothing the player steers by starts the game behind the card it starts
 * from: only from Play, or Enter, does the field wait for a key or a touch.
 *
 * It has a screen reader told what starts or resumes the game, rather than
 * the line that shows it, which is made anew as a phone is turned and would
 * say it again.
 *
 * The board is an application to assistive technology, named for the sky
 * and described by its keys, so a screen reader hands it the arrow keys
 * rather than reading with them; the canvas in it is hidden.
 */
@Component({
  selector: "app-board",
  imports: [BoardCardComponent, CanvasCardsComponent, PhaserCanvasComponent],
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
  private readonly announcer = inject(AnnouncerService);
  private readonly viewport = inject(GameViewportService);
  private readonly held = inject(SHARED_HELD_WAYS);
  private readonly feel = inject(TuningService).feel;

  /** Whether How to play is loading, to open once it arrives. */
  readonly helpLoading = input.required<boolean>();

  /** Emitted when the player asks for How to play, from the card the game starts from. */
  readonly openHelp = output();

  /** Hands the board the focus, as a game begins and for a press on it. */
  protected readonly boardFocus = boardFocus();

  /** The canvas, as the board last measured it. */
  private readonly room = canvasRoom();

  /** The device pixels to a CSS pixel the canvas renders at, as the board last measured it, or as the display has it until then, which the layout check reads. */
  protected readonly pixelRatio = this.room.pixelRatio;

  private readonly shownState = linkedSignal(() => this.shownNow(), {
    equal: showAlike,
  });

  /** The game as what stands around the sky shows it: as the last frame left it, or as it stood when it came on the board after that. */
  readonly shown = this.shownState.asReadonly();

  /** Where the scene last laid the sky out, in CSS pixels on the canvas. */
  private readonly laidOut = signal<CssLayout | null>(null);

  /** The sky's rectangle, for the layout check: x, y, width and height. */
  protected readonly boardRect = computed(() => {
    const layout = this.laidOut();
    return layout && rectAttribute(layout.sky);
  });

  /**
   * Where the sky lies, and all that stands around it: as the scene last laid
   * them out or, until it has, as it will on the canvas as last measured, or
   * null before it is measured.
   */
  readonly layout = computed<CssLayout | null>(() => {
    const viewport = this.room.viewport();
    return this.laidOut() ?? (viewport && cssLayoutOf(layoutOf(viewport)));
  });

  /** Lays the placeholder, the focus ring and the cards over the sky. */
  protected readonly skyStyle = computed(() => {
    const layout = this.layout();
    return layout && cssRectStyle(layout.sky);
  });

  /** Whether the player pressed Play, or Enter as it, which puts the card the game starts from away for good. */
  private readonly playPressed = signal(false);

  /**
   * The game's card over the sky, or null for none: until the scene has
   * drawn, as Play does nothing before then, while the canvas shows its own,
   * and once a game has begun, since a new game is asked for already.
   */
  protected readonly card = computed<BoardCard | null>(() => {
    if (this.canvas().state() !== "ready") return null;
    const outcome = this.game.outcome();
    if (outcome === "paused") return "paused";
    const unasked = this.game.runs() === 0 && !this.playPressed();
    return outcome === "ready" && unasked ? "start" : null;
  });

  /** Whether the game takes what the player steers by: it is drawn, under no card, and not over. */
  readonly inPlay = computed(
    () => this.game.drawn() && !this.game.ended() && this.card() === null,
  );

  /** The way the player slides on a touch screen, or null where there are keys. */
  private readonly touchWay = computed(() =>
    this.viewport.isTouchScreen() ? this.settings.settings().way : null,
  );

  /** What asks for the move that starts or resumes the game, or null while nothing waits for one. */
  readonly prompt = computed<Prompt | null>(() => {
    const { waitsTo } = this.shown();
    if (!this.inPlay() || waitsTo === null) return null;
    return promptFor(waitsTo, this.touchWay());
  });

  /**
   * The colors the game is drawn in, from the palette on the page, a new
   * object when their roles or the palette's mode change.
   */
  private readonly palette = inject(ThemeService).palette(
    ART_ROLES,
    artPalette,
  );

  private readonly picturesState = signal<(() => Pictures) | null>(null);

  /** What returns the sleepers' pictures as the scene last drew them, or null before it has. It encodes them as it is first called, so call it only as they are shown. */
  readonly pictures = this.picturesState.asReadonly();

  /** Takes each drawing's pictures: the first at once, and a later one once the scene's art has settled. */
  private readonly takePictures = settledPictures<() => Pictures>(
    (pictures) => {
      this.picturesState.set(pictures);
    },
  );

  /** What the scene is handed: plain functions over the board and the game. */
  private readonly sceneOptions: FuzzSnoozeSceneOptions = {
    tick: (deltaMs, steer, hear) => {
      this.game.tick(deltaMs, this.card() === "start" ? STILL : steer, hear);
      this.shownState.set(this.shownNow());
    },
    frame: () => this.game.frame(),
    run: () => this.game.runs(),
    palette: () => this.palette(),
    feel: () => this.feel(),
    motion: () => !this.settings.lessMotion(),
    sound: () => this.settings.settings().sound,
    shellSounds: () => this.game.sounds.take(),
    touch: () => this.settings.settings(),
    held: this.held,
    command: (command) => {
      if (this.card() !== "start") this.game.command(command);
      else if (command === "go") this.play();
    },
    onLayout: (layout) => {
      this.laidOut.set(layout);
    },
    onPictures: (pictures) => {
      this.takePictures(pictures);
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

  constructor() {
    // Both after rendering, since the canvas's state needs the scene it is
    // given. Nothing goes on before the scene that moves it is drawn, and this
    // comes first, as a game counts as drawn until it is told otherwise.
    afterRenderEffect(() => {
      this.game.setDrawn(this.canvas().state() === "ready");
    });
    afterRenderEffect(() => {
      // Said again for a new game begun as the last one waited too, since what
      // was said is cleared as a game begins.
      this.game.runs();
      const prompt = this.prompt();
      if (prompt !== null) this.announcer.say(prompt.said);
    });
  }

  /** Puts the focus on the board after Angular's next render, as a game begins or goes on. */
  focus(options?: FocusOptions): void {
    this.boardFocus.focus(options);
  }

  /**
   * Puts the card the game starts from away, and has the board wait for the
   * player's first move, with the focus: a fresh one, as a key or a finger
   * down behind the card counts for nothing.
   */
  protected play(): void {
    this.game.sounds.add("button");
    this.playPressed.set(true);
    this.held.letGo();
    this.host.nativeElement.focus();
  }

  /** Asks for How to play, from the card the game starts from. */
  protected help(): void {
    this.game.sounds.add("button");
    this.openHelp.emit();
  }

  /** Goes on with the paused game, and hands the focus back to the board. */
  protected resume(): void {
    this.game.resume();
    this.host.nativeElement.focus();
  }

  /** Starts a new game, from Paused's card, asking first. */
  protected newGame(): void {
    this.game.sounds.add("button");
    void this.game.newGame();
  }

  /** Returns the game as what stands around the sky shows it now. */
  private shownNow(): ShownField {
    return shownField(this.game.frame().field, this.feel());
  }
}
