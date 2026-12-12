import { Grid, GridCell, GridCellWidget, GridRow } from "@angular/aria/grid";
import { Tab, TabList, Tabs } from "@angular/aria/tabs";
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
  viewChildren,
} from "@angular/core";
import { itemAt } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { DYE_IDS, DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import {
  type RoomThingId,
  isRoomThingId,
} from "../../rules/catalog/room_things";
import { type SpotId, isSpotId } from "../../rules/catalog/spots";
import type { Tap } from "../../rules/game/act";
import type { Away, Part, Place } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import { keptPart } from "../../rules/look/keeps";
import { ownedRoomThings, ownedTiles } from "../../rules/visits/gifts";
import { keepsOf } from "../../rules/visits/requests";
import { visitInPlay } from "../../rules/visits/visits";
import type { At } from "../../view/moment/moment";
import { type PageRoom, pageShowing, pagesOf } from "../../view/tiles/pages";
import { keptLine } from "../../view/words/visit_words";
import { DebugService } from "../debug/debug.service";
import { type Lands, TileDragService } from "../drag/tile_drag.service";
import { TilePicturesService } from "../pictures/tile_pictures.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { ROOM_TABS } from "../room/room_tabs";
import { roomTileTap, roomTilesOf } from "../room/room_tiles";
import { roomWords } from "../room/room_words";
import { type Swatch, SwatchesComponent } from "../swatches/swatches.component";
import { keptTabs } from "../visit/kept_tabs";
import { LEAST_TILE, pageRoomOf } from "./page_room";
import { type ShelfPart, type ShelfTab, isTabLocked } from "./shelf_tabs";
import {
  type NothingTile,
  type ShelfTile,
  type ThingTile,
  type TileId,
  tapOf,
  tilesOf,
} from "./shelf_tiles";
import { type ShelfWords, shelfWords } from "./shelf_words";

/** Returns where a point on the page, as a pointer's client coordinates give it, lies in the fuzzball's units, or undefined where the stage can't say yet. */
export type TileAt = (clientX: number, clientY: number) => At | undefined;

/** Returns what says whether a point on the page, as a pointer's client coordinates give it, lands on the fuzzball, as a tile dragged there does, the page as it lies when it is called. */
export type OnFuzzball = () => Lands;

/** A part shown on a shelf: a dressing room's part, or a room's spot. */
type ShelfPartId = Part | SpotId;

/** A tile's id on a shelf: a dressing room's tile, or a room thing. */
type ShelfTileId = TileId | RoomThingId;

/** Describes a tab as the shelves show it, by its first part's id, which Angular Aria's tab list knows it by. */
interface ShownTab {
  readonly key: ShelfPartId;
  /** The id of its element, which names the panel while it is open. */
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
  /** Whether the game keeps every part of it, which shows a lock. */
  readonly locked: boolean;
  /** What names it, its name read as locked where it is. */
  readonly label: string;
}

/** Describes a part of the open tab as the shelves show it, a tab of its own where the open tab has several. */
interface ShownPart extends ShelfPart<ShelfPartId> {
  /** The id of its element, which names the part's panel while it is open. */
  readonly tabId: string;
  /** Whether the game keeps it, which shows a lock. */
  readonly locked: boolean;
  /** What names it, its name read as locked where it is. */
  readonly label: string;
}

/** Describes what names the open part's panel: the part's own tab where the open tab has several, else nothing, the tab's panel being the part's. */
interface PartPanel {
  readonly role: "tabpanel" | null;
  readonly labelledBy: string | null;
}

/**
 * Which of two shakes a refused tile plays: alike but for their names, a
 * click playing the other of the two from the one before, so each click
 * starts a shake afresh.
 */
type Shake = "a" | "b";

/** Describes the answer a tile shows to a click on it refused: its shake, and the words that cover its name. */
interface Refused {
  readonly shake: Shake;
  readonly words: string;
}

/** Describes the answer to the last click on a refused tile: its key, and the answer it shows. */
interface Refusal extends Refused {
  readonly key: string;
}

/** Describes a thing's tile on the page shown, with its picture, where one is made, whether it is refused, a gift to come or on a part the game keeps, and its answer while it shows. */
interface ShownThing extends ThingTile<ShelfTileId> {
  readonly key: string;
  /** What names it: its name, then its marks' words, then whether it is a gift to come. */
  readonly label: string;
  readonly picture: string | undefined;
  readonly refused: boolean;
  readonly answer: Refused | null;
}

/** Describes the Nothing tile on the page shown, whether it is refused, on a part the game keeps, and its answer while it shows. */
interface ShownNothing extends NothingTile {
  readonly key: string;
  readonly refused: boolean;
  readonly answer: Refused | null;
}

/** Describes a tile on the page shown. */
type ShownTile = ShownThing | ShownNothing;

/** Describes a dot of the page shown, which shows its page as it is clicked. */
interface PageDot {
  readonly index: number;
  readonly name: string;
  readonly current: "page" | null;
}

/** Describes the arrows and dots that turn the pages, where the shelf has more than one. */
interface Pager {
  /** Whether the arrow back is dimmed: the first page is shown. */
  readonly backDimmed: boolean;
  /** Whether the arrow on is dimmed: the last page is shown. */
  readonly onDimmed: boolean;
  readonly dots: readonly PageDot[];
}

/** How long a refused tile shows its words once it is clicked, in ms. */
const REFUSAL_MS = 2000;

/** The words a gift to come shows as it is clicked. */
const GIFT_WORDS = "A gift to come";

/** How tall the shelf's arrows and dots are under its tiles, in CSS px, kept for them whether they show or not. */
const PAGER = 44;

/** The gap over the shelf's tiles, in CSS px, where the page sets no `--shelf-gap`: the shelves' own (`--fz-space-2`). */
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

/** Returns the gap the shelf leaves over its tiles, half of it over its arrows, as its `--shelf-gap` says, or the shelves' own where it says none. */
function shelfGapOf(style: CSSStyleDeclaration): number {
  const gap = Number.parseFloat(style.getPropertyValue("--shelf-gap"));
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
 * Returns the words that name a tab or a tile, its name first, joined as
 * one phrase, "Round glasses, Cozy, Fancy" or "Nightcap, a gift to come",
 * leaving out what is false: one string, as a browser reads it, where words
 * in parts of their own may read with a space before each comma.
 */
function phrase(...words: readonly (string | false)[]): string {
  return words.filter((word) => word !== false).join(", ");
}

/**
 * Shows the dressing room's shelves: the 7 tabs, the open one's parts where
 * it has several, what the shelf says over its tiles (its worn thing, styles,
 * swatches or kept line, and Shake off on clingers), and the open part's
 * tiles a page at a time, each a picture of its thing, worn or locked as the
 * game has it, as many to a page as the room the page gives them fits, in
 * the columns its `--least-columns` asks for at the fewest, and as small as
 * its `--least-tile` lets them be to fit a short room. In a room, it shows
 * the room's 7 tabs, the open one's spots and the open spot's tiles, and
 * over them the thing in it and its styles, or "Nothing here", and the
 * swatches that dye it.
 *
 * A tab or a part opens its shelf through the game, and a tile plays its
 * tap there, a locked or kept one too, for the game to refuse while shaking
 * with its words; a thing put on flies from its tile, which `tileAt` places
 * on the stage. A page turned sounds through the game, keeps its first tile
 * in view as the room changes, and goes back to the first as another part
 * opens; a tile pressed dips as far as the feel the game plays at says.
 *
 * In the dressing room, an unworn, unrefused thing's tile can be dragged
 * onto the fuzzball (C21), which `onFuzzball` says a point lands on: let go
 * there, it plays the tile's tap, the thing flying from where it was let go.
 * A finger dragging a tile drags it rather than scrolling the shelves, but
 * where they scroll, as on the smallest phone, a finger moved up or down
 * scrolls them, and one moved across first drags the tile.
 */
@Component({
  selector: "app-shelves",
  imports: [
    Grid,
    GridCell,
    GridCellWidget,
    GridRow,
    IconComponent,
    SwatchesComponent,
    Tab,
    TabList,
    Tabs,
  ],
  templateUrl: "./shelves.component.html",
  styleUrl: "./shelves.component.scss",
  host: {
    "[class.room-tabs]": "decorating()",
    "[style.--shelf-press-dip]": "pressDip()",
    "[style.--shelf-tile-touch]": "tileTouch()",
  },
})
export class ShelvesComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly debug = inject(DebugService);
  private readonly settings = inject(SettingsService);
  private readonly pictures = inject(TilePicturesService);
  private readonly drag = inject(TileDragService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly over = viewChild.required<ElementRef<HTMLElement>>("over");
  private readonly tabList = viewChild.required("tabList", { read: TabList });
  private readonly partList = viewChild.required("partList", { read: TabList });
  private readonly tileWidgets = viewChildren(GridCellWidget);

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
  private readonly tabs = computed<readonly ShelfTab<ShelfPartId>[]>(() =>
    this.decorating() ? ROOM_TABS : keptTabs(this.keeps()),
  );

  /** The part whose shelf is open, or the room's spot. */
  protected readonly part = computed<ShelfPartId>(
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
  private readonly tiles = computed<readonly ShelfTile<ShelfTileId>[]>(() => {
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
  protected readonly swatches = computed<readonly Swatch[] | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const { dyes } = this.palettes.paletteOf(kit)();
    return DYE_IDS.map((id) => ({
      id,
      name: DYE_NAMES[id],
      color: cssHex(dyes[id].main),
    }));
  });

  /** How far a tile pressed dips, as a share of its size, as the feel the game plays at has it, or null, the shelf's own, while the view's parts load. */
  protected readonly pressDip = computed(() => {
    const kit = this.views.kit();
    return kit === null ? null : this.debug.feelOr(kit.FEEL).pressDip;
  });

  /** The room a page has for its tiles, as the shelf was last measured. */
  protected readonly room = signal<PageRoom>(PHONE_ROOM);

  /** The answer to the last click on a refused tile, while it shows: none once another part opens or a page turns. */
  private readonly refusal = linkedSignal<ShelfPartId, Refusal | null>({
    source: this.part,
    computation: () => null,
  });

  private refusalTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly shownTabs = computed<readonly ShownTab[]>(() =>
    this.tabs().map((tab, index) => {
      const locked = isTabLocked(tab);
      return {
        key: tab.parts[0].id,
        id: `shelf-tab-${String(index)}`,
        name: tab.name,
        icon: tab.icon,
        locked,
        label: phrase(tab.name, locked && "locked"),
      };
    }),
  );

  /**
   * The place of the open tab among the tabs: the one holding the open part,
   * as one always does, the dressing room's tabs holding every part and a
   * room's every spot.
   */
  private readonly openIndex = computed(() =>
    this.tabs().findIndex((tab) =>
      tab.parts.some((part) => part.id === this.part()),
    ),
  );

  /** The open tab, as the shelves show it. */
  protected readonly openTab = computed(() =>
    itemAt(this.shownTabs(), this.openIndex()),
  );

  /** The open tab's parts, as its tab defines them. */
  private readonly openParts = computed(
    () => itemAt(this.tabs(), this.openIndex()).parts,
  );

  /** The open tab's parts, each a tab of its own, where it has several; none where it has 1. */
  protected readonly partTabs = computed<readonly ShownPart[]>(() => {
    const parts = this.openParts();
    return parts.length > 1
      ? parts.map((part, index) => {
          const locked = part.kept !== undefined;
          return {
            ...part,
            tabId: `shelf-part-${String(index)}`,
            locked,
            label: phrase(part.name, locked && "locked"),
          };
        })
      : [];
  });

  /** Whether the open tab's parts show, each a tab of its own. */
  protected readonly showsParts = computed(() => this.partTabs().length > 0);

  protected readonly partPanel = computed<PartPanel>(() => {
    const tabId = this.partTabs().find(
      (part) => part.id === this.part(),
    )?.tabId;
    return tabId === undefined
      ? { role: null, labelledBy: null }
      : { role: "tabpanel", labelledBy: tabId };
  });

  /** The open part, as its tab defines it. */
  private readonly openPart = computed(() => {
    const parts = this.openParts();
    return itemAt(
      parts,
      parts.findIndex((part) => part.id === this.part()),
    );
  });

  /** The open part's name, which names its grid of tiles, read as locked where the game keeps the part, as its tab is. */
  protected readonly partName = computed(() => {
    const { name, kept } = this.openPart();
    return phrase(name, kept !== undefined && "locked");
  });

  /** The place on the shelf of the first tile shown, which a page turned moves and another part opened puts back. */
  private readonly firstShown = linkedSignal<ShelfPartId, number>({
    source: this.part,
    computation: () => 0,
  });

  private readonly pages = computed(() => pagesOf(this.tiles(), this.room()));

  /** The page shown: the one holding the first tile shown, or the last where the shelf has grown shorter. */
  private readonly shownPage = computed(() =>
    pageShowing(this.pages(), this.firstShown()),
  );

  /** The page shown's tiles, row by row, each thing's with its picture. */
  protected readonly shownRows = computed<readonly (readonly ShownTile[])[]>(
    () => {
      const refusal = this.refusal();
      const kept = this.openPart().kept !== undefined;
      const answerOf = (key: string): Refused | null =>
        refusal?.key === key ? refusal : null;
      return this.shownPage().rows.map((row) =>
        row.map((tile) =>
          tile.kind === "nothing"
            ? {
                ...tile,
                key: "nothing",
                refused: kept,
                answer: answerOf("nothing"),
              }
            : {
                ...tile,
                key: `thing:${tile.id}`,
                label: phrase(
                  tile.name,
                  ...tile.marks.map((mark) => mark.word),
                  tile.locked && "a gift to come",
                ),
                picture: this.pictureOf(tile.id),
                refused: kept || tile.locked,
                answer: answerOf(`thing:${tile.id}`),
              },
        ),
      );
    },
  );

  /** The place of the page shown among the pages, from 0. */
  private readonly shownIndex = computed(() =>
    this.pages().indexOf(this.shownPage()),
  );

  protected readonly pager = computed<Pager | null>(() => {
    const count = this.pages().length;
    const shown = this.shownIndex();
    if (count < 2) return null;
    return {
      backDimmed: shown === 0,
      onDimmed: shown === count - 1,
      dots: this.pages().map((_, index) => ({
        index,
        name: `Page ${String(index + 1)} of ${String(count)}`,
        current: index === shown ? "page" : null,
      })),
    };
  });

  constructor() {
    const element = this.host.nativeElement;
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
      clearTimeout(this.refusalTimer);
    });
  }

  /** Asks for the first part of the tab Angular Aria's tab list chose, where it isn't open. */
  protected chooseTab(key: string | undefined): void {
    const open = this.openTab().key;
    if (key === open) return;
    const tabs = this.shownTabs();
    this.open(
      itemAt(
        tabs,
        tabs.findIndex((tab) => tab.key === key),
      ).key,
    );
    // Angular Aria mutates selectedTab before emitting, and Angular's
    // one-way binding won't re-push an unchanged value if the game refuses
    // the switch, so snap back to whichever tab is actually open.
    this.tabList().selectedTab.set(this.openTab().key);
  }

  /** Asks for the part of the open tab Angular Aria's tab list chose, where it isn't open. */
  protected choosePart(id: string | undefined): void {
    const open = this.part();
    if (id === open) return;
    const parts = this.partTabs();
    this.open(
      itemAt(
        parts,
        parts.findIndex((part) => part.id === id),
      ).id,
    );
    // Snap back if the game refused the switch, as chooseTab() does.
    this.partList().selectedTab.set(this.part());
  }

  /** Shows a page, from 0, where the shelf has it, takes away any refusal, and sounds the page turn. */
  protected show(index: number): void {
    const page = this.pages()[index];
    if (page === undefined) return;
    this.firstShown.set(page.first);
    this.refusal.set(null);
    this.game.soundPress("page");
  }

  /** Shows the page a step back or on from the one shown, where there is one. */
  protected turn(step: -1 | 1): void {
    this.show(this.shownIndex() + step);
  }

  /** Begins dragging an unworn, unrefused dressing-room tile's picture onto the fuzzball. */
  protected beginDrag(
    event: PointerEvent,
    tile: ShownThing,
    button: HTMLButtonElement,
  ): void {
    if (this.decorating() || tile.worn || tile.refused) return;
    const picture = button.querySelector("img");
    if (picture === null) return;
    this.drag.begin(event, picture, {
      scrolls: this.scrolls(),
      landing: () => this.onFuzzball()(),
      wear: (x, y) => {
        this.playTap(tile.id, [x, y]);
      },
    });
  }

  /** Plays a tile's tap from its middle on the page, shaking a refused tile with its words. */
  protected tapTile(tile: ShownTile, button: HTMLButtonElement): void {
    if (tile.refused) {
      const { kept } = this.openPart();
      this.refusal.set({
        key: tile.key,
        shake: this.refusal()?.shake === "a" ? "b" : "a",
        words: kept ?? GIFT_WORDS,
      });
      clearTimeout(this.refusalTimer);
      this.refusalTimer = setTimeout(() => {
        this.refusal.set(null);
      }, REFUSAL_MS);
    }
    const box = button.getBoundingClientRect();
    this.playTap(tile.kind === "nothing" ? null : tile.id, [
      box.left + box.width / 2,
      box.top + box.height / 2,
    ]);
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
    if (focused) {
      this.tileWidgets()
        .find((widget) => widget.active())
        ?.element.focus();
    }
  }

  /** Returns a tile's picture, a room thing's too, by the id it shows, made the first time its page shows, and kept. */
  private pictureOf(id: ShelfTileId): string | undefined {
    return isRoomThingId(id)
      ? this.pictures.roomPictureOf(id)
      : this.pictures.pictureOf(id);
  }

  /** Opens the part a tab or a part's own tab asks for, or the room's spot. */
  private open(part: ShelfPartId): void {
    this.game.play(
      isSpotId(part)
        ? { kind: "spotShelf", spot: part }
        : { kind: "shelf", part },
    );
  }

  /** Plays a tile's tap, a room's in a room, flying from a point on the page. */
  private playTap(
    id: ShelfTileId | null,
    atPoint: readonly [x: number, y: number],
  ): void {
    const at = this.tileAt()(...atPoint);
    let tap: Tap | null = null;
    if (this.inRoom() !== null) {
      tap = roomTileTap(id);
    } else if (id === null || !isRoomThingId(id)) {
      tap = tapOf(id);
    }
    if (tap !== null) this.game.play(tap, at);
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
