import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import {
  ShelfComponent,
  type ShelfTab,
  type ShelfTile,
} from "@fz/dress-up/app/shelf";
import { type Swatch, SwatchesComponent } from "@fz/dress-up/app/swatches";
import { cssHex } from "@fz/phaser/color";
import type { PageRoom } from "@fz/dress-up/view/pages";
import { IconComponent } from "@fz/ui/icon";
import { DYE_IDS, DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import {
  type RoomThingId,
  isRoomThingId,
} from "../../rules/catalog/room_things";
import { type SpotId, isSpotId } from "../../rules/catalog/spots";
import type { Tap } from "../../rules/game/act";
import type { Away, Part, Place } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import { ownedRoomThings, ownedTiles } from "../../rules/visits/gifts";
import { keptPart } from "../../rules/look/keeps";
import { keepsOf } from "../../rules/visits/requests";
import { visitInPlay } from "../../rules/visits/visits";
import type { At } from "../../view/moment/moment";
import { DebugService } from "../debug/debug.service";
import { type Lands, TileDragService } from "../drag/tile_drag.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { ROOM_TABS } from "../room/room_tabs";
import { roomTileTap, roomTilesOf } from "../room/room_tiles";
import { roomWords } from "../room/room_words";
import { TilePicturesService } from "../pictures/tile_pictures.service";
import { keptLine } from "../../view/words/visit_words";
import { keptTabs } from "../visit/kept_tabs";
import { LEAST_TILE, pageRoomOf } from "./page_room";
import { type TileId, tapOf, tilesOf } from "./shelf_tiles";
import { type ShelfWords, shelfWords } from "./shelf_words";

/** Returns where a point on the page, as a pointer's client coordinates give it, lies in the fuzzball's units, or undefined where the stage can't say yet. */
export type TileAt = (clientX: number, clientY: number) => At | undefined;

/** Returns what says whether a point on the page, as a pointer's client coordinates give it, lands on the fuzzball, as a tile dragged there does, the page as it lies when it is called. */
export type OnFuzzball = () => Lands;

/** Returns the picture of a tile of the dressing room's shelf a press went down on, whose thing a drag can put on, or null for a press elsewhere: on a room's tile, Nothing, a tile worn or one refused, as a gift to come or on a part kept is. */
function draggedPicture(target: EventTarget | null): HTMLImageElement | null {
  const tile =
    target instanceof Element
      ? target.closest('[role="grid"] button:not([aria-pressed="true"])')
      : null;
  if (tile === null || tile.getAttribute("aria-disabled") === "true") {
    return null;
  }
  return tile.querySelector("img");
}

/** How tall the shelf's arrows and dots are under its tiles, in CSS px, kept for them whether they show or not. */
const PAGER = 44;

/** The gap over the shelf's tiles, in CSS px, where the page sets no `--fz-shelf-gap`: `<fz-shelf>`'s own (`--fz-space-2`). */
const SHELF_GAP = 8;

/** The room a page has before the shelf is measured: the design's phone's. */
const PHONE_ROOM: PageRoom = { columns: 4, rows: 1 };

/** Returns the fewest columns the page lays the shelf's tiles in, as its `--least-columns` says, or 1 where it says none. */
function leastColumnsOf(style: CSSStyleDeclaration): number {
  const least = Number.parseInt(style.getPropertyValue("--least-columns"), 10);
  return Number.isNaN(least) ? 1 : least;
}

/** Returns the least a tile is across where its room is short, in CSS px, as the page's `--least-tile` says, or a finger's tap where it says none. */
function leastTileOf(style: CSSStyleDeclaration): number {
  const least = Number.parseFloat(style.getPropertyValue("--least-tile"));
  return Number.isNaN(least) ? LEAST_TILE : least;
}

/** Returns the gap the shelf leaves over its tiles, half of it over its arrows, as its `--fz-shelf-gap` says, or the shelf's own where it says none. */
function shelfGapOf(style: CSSStyleDeclaration): number {
  const gap = Number.parseFloat(style.getPropertyValue("--fz-shelf-gap"));
  return Number.isNaN(gap) ? SHELF_GAP : gap;
}

/** Returns the room shown, under the house card too, with its spot whose shelf is open, or null while the player is in no room. */
function roomOf(place: Place): Extract<Away, { kind: "room" }> | null {
  const shown = placeShown(place);
  return shown.kind === "room" ? shown : null;
}

/** Returns the part open in the dressing room, under the house card too, or the hats', where a game begins, while the player is elsewhere. */
function partOf(place: Place): Part {
  const shown = placeShown(place);
  return shown.kind === "dressingRoom" ? shown.part : "hat";
}

/**
 * Shows the dressing room's shelves (`<fz-shelf>`): the 7 tabs, the open
 * one's parts, and the open part's tiles a page at a time, each a picture
 * of its thing, worn or locked as the game has it, as many to a page as
 * the room the page gives them fits, in the columns its `--least-columns`
 * asks for at the fewest, and as small as its `--least-tile` lets them be
 * to fit a short room; and over the tiles, what the shelf has on, and
 * the part's line, or the swatches that dye what it has on, and Shake off
 * on the clingers' shelf. In a room, it shows the room's 7 tabs, the open
 * one's spots and the open spot's tiles, and over them the thing in it and
 * its styles, or "Nothing here", and the swatches that dye it.
 *
 * A tab or a part opens its shelf through the game, and a tile plays its
 * tap there, a locked one too, for the game to refuse; a thing put on
 * flies from its tile, which `tileAt` places on the stage. A page turned
 * sounds through the game, and a tile pressed dips as far as the feel the
 * game plays at says.
 *
 * In the dressing room, a thing's tile can be dragged onto the fuzzball
 * (C21), which `onFuzzball` says a point lands on: let go there, it plays
 * the tile's tap, the thing flying from where it was let go. A finger
 * dragging a tile drags it rather than scrolling the shelves, but where
 * they scroll, as on the smallest phone, a finger moved up or down scrolls
 * them, and one moved across first drags the tile.
 */
@Component({
  selector: "app-shelves",
  imports: [IconComponent, ShelfComponent, SwatchesComponent],
  templateUrl: "./shelves.component.html",
  styleUrl: "./shelves.component.scss",
  host: {
    "[style.--fz-shelf-press-dip]": "pressDip()",
    "[style.--fz-shelf-tile-touch]": "tileTouch()",
  },
})
export class ShelvesComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly debug = inject(DebugService);
  private readonly settings = inject(SettingsService);
  private readonly pictures = inject(TilePicturesService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly over = viewChild.required<ElementRef<HTMLElement>>("over");
  private readonly shelf = viewChild.required(ShelfComponent);

  /** Places a point on the page on the stage, in the fuzzball's units, which a thing put on flies from. */
  readonly tileAt = input<TileAt>(() => undefined);

  /** Returns what says whether a point on the page lands on the fuzzball, as a tile dragged there does. */
  readonly onFuzzball = input<OnFuzzball>(() => () => false);

  /** The room shown, with its spot whose shelf is open, or null while the player is in no room. */
  private readonly inRoom = computed(() => roomOf(this.game.game().place), {
    equal: (was, is) => was?.room === is?.room && was?.part === is?.part,
  });

  /** Whether a room's tabs show, whose words are set a little smaller. */
  protected readonly decorating = computed(() => this.inRoom() !== null);

  /** Whether the shelves run taller than the room the page leaves them, and scroll inside themselves. */
  private readonly scrolls = signal(false);

  /**
   * What a finger may do from a tile: in the dressing room, nothing of the
   * browser's own, so it drags the tile, but scroll the shelves up and down
   * where they scroll; or the shelf's own where a room's tiles, which
   * aren't dragged, show.
   */
  protected readonly tileTouch = computed(() => {
    if (this.decorating()) return null;
    return this.scrolls() ? "pan-y" : "none";
  });

  /** What the request in play keeps as it is, the same value from tap to tap until it changes. */
  private readonly keeps = computed(() =>
    keepsOf(visitInPlay(this.game.game())?.data),
  );

  /** The tabs: a room's while one shows, else the dressing room's, each part the request in play keeps locked. */
  protected readonly tabs = computed<readonly ShelfTab<Part | SpotId>[]>(() =>
    this.decorating() ? ROOM_TABS : keptTabs(this.keeps()),
  );

  /** The part whose shelf is open, or the room's spot. */
  protected readonly part = computed<Part | SpotId>(
    () => this.inRoom()?.part ?? partOf(this.game.game().place),
  );

  /** The stars each visit has given, which change only as a visit gives one. */
  private readonly stars = computed(() => this.game.game().progress.stars);

  /** What the player owns to dress with, worked out again only as the stars change, or everything where the debug menu owns it. */
  private readonly owned = computed(() =>
    this.debug.tilesOwned(ownedTiles(this.stars())),
  );

  /** The room things the player owns, worked out again only as the stars change, or every one where the debug menu owns everything. */
  private readonly ownedInRooms = computed(() =>
    this.debug.roomThingsOwned(ownedRoomThings(this.stars())),
  );

  /** Whether a tile shows its thing's styles: while a visit is in play and Hint is pressed. */
  private readonly marked = computed(
    () => this.game.game().visit !== undefined && this.settings.hints(),
  );

  /** The open part's tiles, or the open spot's in a room. */
  protected readonly tiles = computed<
    readonly ShelfTile<TileId | RoomThingId>[]
  >(() => {
    const { look, house } = this.game.game();
    const room = this.inRoom();
    if (room !== null) {
      return roomTilesOf(room.part, {
        decor: house[room.room],
        owned: this.ownedInRooms(),
        marked: this.marked(),
      });
    }
    return tilesOf(partOf(this.game.game().place), {
      look,
      owned: this.owned(),
      marked: this.marked(),
    });
  });

  /** What the shelf says over its tiles: on a part the request in play keeps, that it keeps it, in place of the swatches, which would dye nothing. */
  protected readonly words = computed<ShelfWords>(() => {
    const { place, look, house } = this.game.game();
    const room = this.inRoom();
    if (room !== null) return roomWords(room.part, house[room.room]);
    const part = partOf(place);
    const said = shelfWords(part, look);
    const kept = keptPart(part, this.keeps());
    return kept === undefined
      ? said
      : { ...said, line: keptLine(kept), dye: null };
  });

  /** A swatch for each dye, in its color in the stage's palette, or null while the view's parts load. */
  protected readonly swatches = computed<readonly Swatch<DyeId>[] | null>(
    () => {
      const kit = this.views.kit();
      if (kit === null) return null;
      const { dyes } = this.palettes.paletteOf(kit)();
      return DYE_IDS.map((id) => ({
        id,
        name: DYE_NAMES[id],
        color: cssHex(dyes[id].main),
      }));
    },
  );

  /** How far a tile pressed dips, as a share of its size, as the feel the game plays at has it, or null, the shelf's own, while the view's parts load. */
  protected readonly pressDip = computed(() => {
    const kit = this.views.kit();
    return kit === null ? null : this.debug.feelOr(kit.FEEL).pressDip;
  });

  /** The room a page has for its tiles, as the shelf was last measured. */
  protected readonly room = signal<PageRoom>(PHONE_ROOM);

  /** Returns a tile's picture, a room thing's too, by the id it shows, made the first time its page shows, and kept. */
  protected readonly pictureOf = (
    id: TileId | RoomThingId,
  ): string | undefined =>
    isRoomThingId(id)
      ? this.pictures.roomPictureOf(id)
      : this.pictures.pictureOf(id);

  /** The middle of the last button pressed in the shelf, on the page, which a thing put on flies from. */
  private pressedAt: readonly [x: number, y: number] | null = null;

  /** Where a tile dragged onto the fuzzball was let go, on the page, which its thing flies from in place of the tile's middle, until its tap is played. */
  private droppedAt: readonly [x: number, y: number] | null = null;

  constructor() {
    const element = this.host.nativeElement;
    // Heard on its way down, before the tile's own click emits its tap.
    const notePress = (event: Event): void => {
      const button =
        event.target instanceof Element ? event.target.closest("button") : null;
      const box = button?.getBoundingClientRect();
      this.pressedAt =
        this.droppedAt ??
        (box === undefined
          ? null
          : [box.left + box.width / 2, box.top + box.height / 2]);
      this.droppedAt = null;
    };
    element.addEventListener("click", notePress, { capture: true });
    const drag = inject(TileDragService);
    const beginDrag = (event: PointerEvent): void => {
      if (this.decorating()) return;
      const picture = draggedPicture(event.target);
      if (picture === null) return;
      drag.begin(event, picture, {
        scrolls: this.scrolls(),
        landing: () => this.onFuzzball()(),
        wear: (x, y) => {
          this.droppedAt = [x, y];
          picture.closest("button")?.click();
          this.droppedAt = null;
        },
      });
    };
    element.addEventListener("pointerdown", beginDrag);
    // Whether the shelves scroll, read as they change size, though no tile
    // changes, and as what they hold changes, though they keep their size.
    const readScrolls = (): void => {
      this.scrolls.set(element.scrollHeight > element.clientHeight);
    };
    const resized = new ResizeObserver(() => {
      this.measure();
      readScrolls();
    });
    // Measured as the page first renders, so the tiles are first painted
    // where they stay: the render a resize observer's first report asks
    // for comes after the first paint.
    afterNextRender({
      read: () => {
        this.measure();
        resized.observe(element);
      },
    });
    afterRenderEffect({
      read: () => {
        this.tabs();
        this.part();
        this.words();
        this.tiles();
        this.swatches();
        this.room();
        readScrolls();
      },
    });
    inject(DestroyRef).onDestroy(() => {
      resized.disconnect();
      element.removeEventListener("click", notePress, { capture: true });
      element.removeEventListener("pointerdown", beginDrag);
    });
  }

  /** Opens the part a tab or a part's own tab asks for, or the room's spot. */
  protected open(part: Part | SpotId): void {
    this.game.play(
      isSpotId(part)
        ? { kind: "spotShelf", spot: part }
        : { kind: "shelf", part },
    );
  }

  /** Plays a tile's tap, a room's in a room, from where it lies on the stage. */
  protected tap(id: TileId | RoomThingId | null): void {
    const pressed = this.pressedAt;
    this.pressedAt = null;
    const at = pressed === null ? undefined : this.tileAt()(...pressed);
    let tap: Tap | null = null;
    if (this.inRoom() !== null) {
      tap = roomTileTap(id);
    } else if (id === null || !isRoomThingId(id)) {
      tap = tapOf(id);
    }
    if (tap !== null) this.game.play(tap, at);
  }

  /** Dyes what the open shelf has on with a swatch's dye. */
  protected dyeWith(dye: DyeId): void {
    this.game.play({ kind: "swatch", dye });
  }

  /**
   * Shakes every clinger off, which takes Shake off from the page; where it
   * had the focus, the focus moves to the tiles, on the one their single
   * stop rests on, so a player at the keys keeps their place.
   */
  protected shakeOff(button: HTMLElement): void {
    const focused = button === button.ownerDocument.activeElement;
    this.game.play({ kind: "shake" });
    if (focused) this.shelf().focusTiles();
  }

  /** Sounds a page of the shelf turned. */
  protected soundPage(): void {
    this.game.soundPress("page");
  }

  /** Works out the room a page has from the room the shelf has under what it says over its tiles. */
  private measure(): void {
    const element = this.host.nativeElement;
    const shelf = element.getBoundingClientRect();
    const over = this.over().nativeElement.getBoundingClientRect();
    const style = getComputedStyle(element);
    const gap = shelfGapOf(style);
    const room = pageRoomOf(
      shelf.width,
      shelf.bottom - over.bottom - gap - gap / 2 - PAGER,
      leastColumnsOf(style),
      leastTileOf(style),
    );
    const was = this.room();
    if (room.columns !== was.columns || room.rows !== was.rows) {
      this.room.set(room);
    }
  }
}
