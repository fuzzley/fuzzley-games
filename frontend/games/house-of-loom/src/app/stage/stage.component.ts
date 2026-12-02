import {
  Component,
  ElementRef,
  computed,
  inject,
  viewChild,
} from "@angular/core";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardHostOptions,
  canvasRoom,
} from "@fz/phaser/canvas";
import type { HostOptions } from "@fz/phaser/host";
import { NO_INSETS } from "@fz/phaser/insets";
import { cssRectStyle } from "@fz/phaser/layout";
import { type IconName, IconComponent } from "@fz/ui/icon";
import { ThemeService } from "@fz/ui/theme";
import type { HouseOfLoomSceneOptions } from "../../scene/house_of_loom_scene";
import type { StagePictures } from "../../scene/parts";
import { placeOf, stageLayout } from "../../view/stage/stage_layout";
import {
  CORNERS,
  type Corner,
  type StageLayout,
  type StageView,
} from "../../view/stage/stage_view";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import type { ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";

/** Describes a corner button: its name, which its tooltip shows, and its icon. */
interface CornerFace {
  readonly label: string;
  readonly icon: IconName;
}

/** Each corner button's name and icon, as the design's screen draws them. */
const CORNER_FACES = {
  undo: { label: "Undo", icon: "undo" },
  surprise: { label: "Surprise me", icon: "dice" },
  restart: { label: "Restart", icon: "restart" },
} as const satisfies Readonly<Record<Corner, CornerFace>>;

/** The id of the line that says how the fuzzball's static is charged. */
const FUZZBALL_HINT = "fuzzball-hint";

/**
 * Shows the stage: the canvas the scene draws it on, loaded by `import()`
 * with the view's parts, which takes no input of its own; a well where the
 * stage will be, until the scene has drawn; the canvas's own cards, that
 * the stage is still loading on a slow connection, or that it couldn't be
 * drawn; and the buttons over it (C2), each where `stageLayout()` puts it
 * (C18): the fuzzball, and Undo, Surprise me and Restart at the corners.
 *
 * A finger or the mouse's main button held on the fuzzball holds it,
 * charging its fur until that pointer lifts, anywhere on the page; a short
 * press hops it, and a touch taken away leaves it as it was. Enter or Space
 * on it, a click with no pointer behind it, steps its static to the next
 * level.
 */
@Component({
  selector: "app-stage",
  imports: [CanvasCardsComponent, IconComponent, PhaserCanvasComponent],
  host: {
    "(window:pointerup)": "lift($event)",
    "(window:pointercancel)": "lift($event)",
  },
  templateUrl: "./stage.component.html",
  styleUrl: "./stage.component.scss",
})
export class StageComponent {
  protected readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly views = inject(ViewKitService);
  private readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly canvas = viewChild.required(PhaserCanvasComponent);

  /** The canvas the stage makes, as the host sizes it, which the stage is laid out on. */
  private readonly measured = canvasRoom();

  /** Where the stage and its places lie on the canvas, or null before the canvas is measured. */
  private readonly laidOut = computed<StageLayout | null>(() => {
    const room = this.measured.viewport();
    return room && stageLayout(room, placeOf(this.game.onStage()));
  });

  /** Where the stage and its places lie, the scene drawing it a pixel wide until the canvas is measured. */
  private readonly layout = computed<StageLayout>(
    () =>
      this.laidOut() ??
      stageLayout(
        {
          width: 1,
          height: 1,
          pixelRatio: this.measured.pixelRatio(),
          insets: NO_INSETS,
        },
        placeOf(this.game.onStage()),
      ),
  );

  /** Where the stage's well lies, in CSS pixels, rounded as the scene rounds the stage, or centered by the stylesheet before the canvas is measured. */
  protected readonly well = computed(() => {
    const laid = this.laidOut();
    if (laid === null) return { centered: true, style: null };
    const { css, roundingCss } = laid;
    return {
      centered: false,
      style: {
        ...cssRectStyle(css),
        "border-radius": `${String(roundingCss)}px`,
      },
    };
  });

  /** The buttons over the stage, each where the layout puts it, or null before the canvas is measured. */
  protected readonly buttons = computed(() => {
    const laid = this.laidOut();
    if (laid === null) return null;
    const canUndo = this.game.canUndo();
    const dressing = this.game.onStage().kind === "look";
    return {
      fuzzball: cssRectStyle(laid.fuzzballBox),
      describedBy: dressing ? FUZZBALL_HINT : null,
      corners: CORNERS.map((corner) => ({
        corner,
        ...CORNER_FACES[corner],
        style: cssRectStyle(laid.corners[corner].box),
        disabled: corner === "undo" && !canUndo ? "true" : null,
      })),
    };
  });

  /**
   * Loads the scene, and Phaser with it, only once the canvas asks, so the
   * shell paints first, with the view's parts it draws the stage by.
   */
  protected readonly scene: SceneSource = async () => {
    const [{ makeHouseOfLoomScene }, kit] = await Promise.all([
      import("../../scene/house_of_loom_scene"),
      this.views.arrived,
    ]);
    return makeHouseOfLoomScene(this.sceneOptions(kit));
  };

  /** What the canvas is handed: the game's name, and no keys, mouse or fingers, as every tap lands on a button of the page's. */
  protected readonly hostOptions: HostOptions = withNoInput(
    boardHostOptions("Liana's House of Loom", this.host.nativeElement),
  );

  /** The pointer holding the fuzzball, or null while none is. */
  private holdingPointer: number | null = null;

  /** Holds the fuzzball for a press of a finger or the mouse's main button, while no other pointer holds it. */
  protected press(event: PointerEvent): void {
    if (event.button !== 0 || this.holdingPointer !== null) return;
    this.holdingPointer = event.pointerId;
    this.game.hold();
  }

  /** Lets go of the fuzzball as the pointer holding it lifts, or cancels the hold as its touch is taken away, anywhere on the page. */
  protected lift(event: PointerEvent): void {
    if (event.pointerId !== this.holdingPointer) return;
    this.holdingPointer = null;
    if (event.type === "pointercancel") this.game.cancelHold();
    else this.game.letGo();
  }

  /** Steps the fuzzball's static up a level for Enter or Space, a click with no pointer behind it; a finger's or the mouse's press played as it went down. */
  protected stepByKey(event: MouseEvent): void {
    if (event.detail !== 0) return;
    this.game.play({ kind: "step" });
  }

  /** Plays a corner button's tap. */
  protected playCorner(corner: Corner): void {
    this.game.play({ kind: corner });
  }

  /** Returns what the scene asks of the shell, read through the view's parts. */
  private sceneOptions(kit: ViewKit): HouseOfLoomSceneOptions {
    const roles = this.theme.roles(kit.STAGE_ROLES);
    const palette = computed(() =>
      kit.stagePalette(roles(), this.theme.mode()),
    );
    const view = computed<StageView>(() => ({
      on: this.game.onStage(),
      palette: palette(),
      lessMotion: this.settings.lessMotion(),
      layout: this.layout(),
    }));
    const pictures: StagePictures = { things: kit.THING_ART, rooms: undefined };
    return {
      view,
      moment: () => this.game.moment(),
      feel: () => kit.FEEL,
      pictures: () => pictures,
      sound: () => this.settings.sound(),
    };
  }
}

/** Returns a host's options with no keys, mouse, fingers or gamepad heard. */
function withNoInput(options: HostOptions): HostOptions {
  return {
    ...options,
    config: {
      ...options.config,
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    },
  };
}
