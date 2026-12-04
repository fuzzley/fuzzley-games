import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
  boardHostOptions,
  canvasRoom,
} from "@fz/phaser/canvas";
import { refocusWhenUncovered } from "@fz/game-ui/play_room";
import type { HostOptions } from "@fz/phaser/host";
import { NO_INSETS } from "@fz/phaser/insets";
import { cssRectStyle } from "@fz/phaser/layout";
import { type IconName, IconComponent } from "@fz/ui/icon";
import type { SpotId } from "../../rules/catalog/spots";
import { decorWords, spotWords } from "../../rules/house/decor_words";
import type { HouseOfLoomSceneOptions } from "../../scene/house_of_loom_scene";
import type { FuzzballDrop } from "../../view/drag/drop";
import { pressedSpots, spotButtons } from "../../view/house/spot_buttons";
import type { StagePictures } from "../../scene/parts";
import type { At } from "../../view/moment/moment";
import {
  fuzzballPoint,
  placeOf,
  stageLayout,
} from "../../view/stage/stage_layout";
import {
  CORNERS,
  type Corner,
  type StageLayout,
  type StageView,
  decorOnStage,
} from "../../view/stage/stage_view";
import { DebugService } from "../debug/debug.service";
import type { Lands } from "../drag/tile_drag.service";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import type { ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";

/** Describes a corner button: its name, which its tooltip shows, and its icon. */
interface CornerFace {
  readonly label: string;
  readonly icon: IconName;
}

/** A corner button that changes the look or the room, each a tool beside the others, unlike House. */
type ToolCorner = Exclude<Corner, "house">;

/** Each tool's corner button's name and icon, as the design's screen draws them. */
const TOOL_FACES = {
  undo: { label: "Undo", icon: "undo" },
  surprise: { label: "Surprise me", icon: "dice" },
  restart: { label: "Restart", icon: "restart" },
} as const satisfies Readonly<Record<ToolCorner, CornerFace>>;

/** The tools' corner buttons, in the order the page takes them: Undo, Surprise me and Restart, before House. */
const TOOLS = CORNERS.filter(
  (corner): corner is ToolCorner => corner !== "house",
);

/** The id of the line that describes the fuzzball: how its static is charged, or what the room it stands in holds. */
const FUZZBALL_HINT = "fuzzball-hint";

/** The runs of a game with none, a dress-up having no run to begin, so `refocusWhenUncovered()` hands the fuzzball the focus only as the page loads and as the last dialog over it closes. */
const NO_RUNS = signal(0).asReadonly();

/**
 * Shows the stage: the canvas the scene draws it on, loaded by `import()`
 * with the view's parts, which takes no input of its own; a well where the
 * stage will be, until the scene has drawn; the canvas's own cards, that
 * the stage is still loading on a slow connection, or that it couldn't be
 * drawn; and the buttons over it (C2), each where `stageLayout()` puts it
 * (C18): the fuzzball, Undo, Surprise me and Restart at the corners,
 * House at the fourth in Liana's berry, busy while the house card loads,
 * and a button over each spot pressed: every spot in a room, and in the
 * dressing room each spot of the room behind the fuzzball whose thing
 * answers a tap.
 *
 * A finger or the mouse's main button held on the fuzzball holds it,
 * charging its fur until that pointer lifts, anywhere on the page, or the
 * player looks away (C5); a short press hops it, and a touch taken away
 * leaves it as it was. Enter or Space
 * on it, a click with no pointer behind it, steps its static to the next
 * level. The fuzzball takes the focus as the page loads, as the last
 * dialog over it closes and as a control in the room that had the focus
 * leaves the page, so the stage's keys play at once, and each button
 * keeps the focus through the moment its tap plays.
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
  private readonly palettes = inject(StagePaletteService);
  private readonly house = inject(HouseArtService);
  private readonly debug = inject(DebugService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly canvas = viewChild.required(PhaserCanvasComponent);
  private readonly fuzzballButton =
    viewChild.required<ElementRef<HTMLButtonElement>>("fuzzballButton");
  private readonly houseButton =
    viewChild.required<ElementRef<HTMLButtonElement>>("houseButton");

  /** Whether the house card is loading after House asked for it, which shows House busy. */
  readonly houseLoading = input(false);

  /** The canvas the stage makes, as the host sizes it, which the stage is laid out on. */
  private readonly measured = canvasRoom();

  /** Where the stage stands, which lays it out: the dressing room or a room, the same value from tap to tap until it changes. */
  private readonly place = computed(() => placeOf(this.game.onStage()));

  /** Where the stage and its places lie on the canvas, or null before the canvas is measured. */
  private readonly laidOut = computed<StageLayout | null>(() => {
    const room = this.measured.viewport();
    return room && stageLayout(room, this.place());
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
        this.place(),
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

  /** The room the stage shows the player in, with what it holds, or null where it shows none. */
  private readonly roomShown = computed(() => {
    const on = this.game.onStage();
    return on.kind === "room" ? on : null;
  });

  /** The id of the line that describes the fuzzball. */
  protected readonly hint = FUZZBALL_HINT;

  /** The look on the stage, the same value from tap to tap until it changes. */
  private readonly look = computed(() => this.game.game().look);

  /** Where the fuzzball takes a tap and a drop, worked out once for each look and layout, or null before the canvas is measured or the view's parts have loaded. */
  private readonly drop = computed<FuzzballDrop | null>(() => {
    const laid = this.laidOut();
    const kit = this.views.kit();
    if (laid === null || kit === null) return null;
    return kit.fuzzballDrop(laid, this.look());
  });

  /**
   * The fuzzball's button: where it lies over the fuzzball, grown to take
   * in the fur drawn about it once the view's parts have loaded, or
   * nowhere before the canvas is measured, and the line that describes it:
   * how to charge its fur in the dressing room, or what the room holds in a
   * room.
   */
  protected readonly fuzzball = computed(() => {
    const laid = this.laidOut();
    const shown = this.roomShown();
    const box = laid && (this.drop()?.box ?? laid.fuzzballBox);
    return {
      style: box && cssRectStyle(box),
      hint:
        shown === null
          ? "Hold it, or press Enter, to charge its fur."
          : decorWords(shown.room, shown.decor),
    };
  });

  /** The spots pressed on the stage, with the room that holds them, the same value from tap to tap until the room or what stands behind the fuzzball changes. */
  private readonly pressed = computed(() => pressedSpots(this.game.onStage()), {
    equal: (was, is) =>
      was?.decor === is?.decor && was?.spots.join() === is?.spots.join(),
  });

  /**
   * Each spot's button, over the spot, a finger's tap at the least, and
   * named by what it holds: every spot of a room, and in the dressing room
   * each of the room behind the fuzzball whose thing answers a tap; or
   * none before the canvas is measured.
   */
  protected readonly spots = computed(() => {
    const laid = this.laidOut();
    const pressed = this.pressed();
    if (laid === null || pressed === null) return [];
    const boxes = spotButtons(laid.spots, laid.css);
    return pressed.spots.map((spot) => ({
      spot,
      name: spotWords(pressed.decor, spot),
      style: cssRectStyle(boxes[spot]),
    }));
  });

  /** The tools' corner buttons, each where the layout puts it, or none before the canvas is measured. */
  protected readonly corners = computed(() => {
    const laid = this.laidOut();
    if (laid === null) return [];
    const canUndo = this.game.canUndo();
    return TOOLS.map((corner) => ({
      corner,
      ...TOOL_FACES[corner],
      style: cssRectStyle(laid.corners[corner].box),
      disabled: corner === "undo" && !canUndo ? "true" : null,
    }));
  });

  /** House: where the layout puts it, in Liana's berry once the view's parts have arrived, or hidden before the canvas is measured, and whether it is busy, while the house card loads. */
  protected readonly houseCorner = computed(() => {
    const laid = this.laidOut();
    const colors = this.palettes.houseButton();
    return {
      hidden: laid === null,
      busy: this.houseLoading() ? "true" : null,
      style: {
        ...(laid === null ? {} : cssRectStyle(laid.corners.house.box)),
        ...(colors === null
          ? {}
          : {
              "--berry": colors.face,
              "--berry-edge": colors.edge,
              "--on-berry": colors.icon,
            }),
      },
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

  constructor() {
    refocusWhenUncovered(
      computed(() => this.fuzzballButton().nativeElement),
      NO_RUNS,
    );
    effect(() => {
      if (decorOnStage(this.game.onStage()) !== null) this.house.need();
    });
  }

  /**
   * Holds the fuzzball for a press of a finger or the mouse's main button,
   * while no other pointer holds it. One whose hold the game has let go of,
   * as the player looked away, holds it no longer, though it never lifted.
   * The press moves no focus, so it never takes the focus out of the room,
   * as a browser that doesn't focus a pressed button, such as Safari, would,
   * and lets go of the hold it began.
   */
  protected press(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    if (this.game.hold()) this.holdingPointer = event.pointerId;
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

  /** Lets Enter held down on the fuzzball step its static once, as C does, by keeping the click a repeat would make. */
  protected stepOnce(event: Event): void {
    if (event instanceof KeyboardEvent && event.repeat) event.preventDefault();
  }

  /** Returns House's button, which the house card's opening takes a press inside for no going back. */
  houseElement(): HTMLElement {
    return this.houseButton().nativeElement;
  }

  /** Hands the fuzzball's button the focus, as a control in the room that had it leaves the page. */
  focusFuzzball(): void {
    this.fuzzballButton().nativeElement.focus();
  }

  /**
   * Returns where a point on the page, as a pointer's client coordinates
   * give it, lies in the fuzzball's units, as a thing put on from a tile
   * there flies from, or undefined before the canvas is measured.
   */
  fuzzballPointAt(clientX: number, clientY: number): At | undefined {
    const laid = this.laidOut();
    if (laid === null) return undefined;
    const { left, top } = this.host.nativeElement.getBoundingClientRect();
    const seated = this.game.game().look.seat !== undefined;
    return fuzzballPoint(laid, clientX - left, clientY - top, seated);
  }

  /**
   * Returns what says whether a point on the page, as a pointer's client
   * coordinates give it, lands on the fuzzball, as a tile dragged there
   * does (C21): on its button, or on the fur drawn about it, which reaches
   * past the button as its static charges; never before the canvas is
   * measured or the view's parts have loaded.
   *
   * It reads where the stage lies on the page as it is called, once for
   * all of a drag's moves, so it is called again where the page may have
   * moved under the drag.
   */
  fuzzballLanding(): Lands {
    const { left, top } = this.host.nativeElement.getBoundingClientRect();
    return (clientX, clientY) =>
      this.drop()?.takes(clientX - left, clientY - top) ?? false;
  }

  /** Plays a spot's tap: its thing answers, where it does, and in a room its shelf opens. */
  protected playSpot(spot: SpotId): void {
    this.game.play({ kind: "spot", spot });
  }

  /** Plays a corner button's tap: a tool's, or House's, which opens the house card. */
  protected playCorner(corner: Corner): void {
    this.game.play({ kind: corner });
  }

  /** Returns what the scene asks of the shell, read through the view's parts. */
  private sceneOptions(kit: ViewKit): HouseOfLoomSceneOptions {
    const palette = this.palettes.paletteOf(kit);
    const view = computed<StageView>(() => ({
      on: this.game.onStage(),
      palette: palette(),
      lessMotion: this.settings.lessMotion(),
      layout: this.layout(),
    }));
    const pictures = computed<StagePictures>(() => ({
      things: kit.THING_ART,
      roomArt: this.house.art() ?? undefined,
    }));
    return {
      view,
      moment: this.game.moment,
      aside: this.game.aside,
      feel: () => this.debug.feelOr(kit.FEEL),
      pictures,
      sound: this.settings.sound,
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
