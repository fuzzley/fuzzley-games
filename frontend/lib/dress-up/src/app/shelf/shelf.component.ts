import {
  Component,
  computed,
  input,
  linkedSignal,
  output,
  viewChild,
} from "@angular/core";
import { Grid, GridCell, GridCellWidget, GridRow } from "@angular/aria/grid";
import { Tab, TabList, Tabs } from "@angular/aria/tabs";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { type PageRoom, pageShowing, pagesOf } from "../../view/pages";

/** Describes a part of a shelf, such as a slot: what one set of tiles offers, by its id and its name. */
export interface ShelfPart<P extends string> {
  readonly id: P;
  readonly name: string;
}

/** Describes a tab of a shelf: its name, its icon and its parts, the first of which it opens. */
export interface ShelfTab<P extends string> {
  readonly name: string;
  readonly icon: IconName;
  readonly parts: readonly [ShelfPart<P>, ...ShelfPart<P>[]];
}

/** Describes a tile of the open part: the thing it offers, by its id, and the word a player reads on it. */
export interface ShelfTile<T extends string> {
  readonly id: T;
  readonly name: string;
}

/** Describes a tab as the shelf shows it, by its first part's id, which Angular Aria's tab list knows it by. */
interface ShownTab<P extends string> {
  readonly key: P;
  /** The id of its element, which names the panel while it is open. */
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
}

/** Describes a part of the open tab as the shelf shows it, a tab of its own where the open tab has several. */
interface ShownPart<P extends string> extends ShelfPart<P> {
  /** The id of its element, which names the part's panel while it is open. */
  readonly tabId: string;
}

/** Describes what names the open part's panel: the part's own tab where the open tab has several, else nothing, the tab's panel being the part's. */
interface PartPanel {
  readonly role: "tabpanel" | null;
  readonly labelledBy: string | null;
}

/** Describes a tile of the page shown, with its picture, where one is made. */
interface ShownTile<T extends string> extends ShelfTile<T> {
  readonly picture: string | undefined;
}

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

/** Tells one shelf's ids apart from another's on the same page. */
let nextShelf = 0;

/**
 * Shows a dress-up game's shelf: a row of tabs, each an icon over its word,
 * the open one selected, over the open part's panel; there, a row of the
 * open tab's parts where it has several, what the game projects, and the
 * open part's tiles a page at a time, with arrows and a dot for each page
 * where there are several.
 *
 * It holds no part of its own: the game hands it the part that is open and
 * hears through `opened` which part a tab or a part's own tab opens, a
 * tab's first, and opens it; the tab chosen is selected only once the game
 * has. It holds the page shown, which goes back to the first as another
 * part opens, and keeps its first tile in view as the room a page has
 * changes.
 *
 * The tabs and the parts are a stop each, as Angular Aria's tab list makes
 * them: the arrow keys move between them, and the one in focus opens. A
 * tab opens in silence, with nothing said through the announcer, since a
 * screen reader reads the tab in focus, selected. The page's tiles are a
 * stop, a grid the arrow keys move through, the page's last tile on a row
 * leading to the next row's first.
 */
@Component({
  selector: "fz-shelf",
  imports: [
    Grid,
    GridCell,
    GridCellWidget,
    GridRow,
    IconComponent,
    Tab,
    TabList,
    Tabs,
  ],
  templateUrl: "./shelf.component.html",
  styleUrl: "./shelf.component.scss",
})
export class ShelfComponent<P extends string, T extends string> {
  private readonly shelfId = `fz-shelf-${String(nextShelf++)}`;

  /** The shelf's tabs, in the order they stand. */
  readonly tabs = input.required<readonly ShelfTab<P>[]>();

  /** The part that is open, one of a tab's. */
  readonly part = input.required<P>();

  /** The open part's tiles, in the order they stand. */
  readonly tiles = input.required<readonly ShelfTile<T>[]>();

  /** The room a page has for its tiles, which the game sets as its layout allows. */
  readonly room = input.required<PageRoom>();

  /**
   * Returns the URL of the picture a thing's tile shows, or undefined while
   * it has none: asked only of the tiles of the page shown, as it shows,
   * so a picture is made the first time its page is.
   */
  readonly pictureOf = input.required<(id: T) => string | undefined>();

  /** Emits the part a tab opens as it is chosen, its first where the tab isn't open, or the part chosen of the open tab's. */
  readonly opened = output<P>();

  /** Emits the id of the thing whose tile is clicked. */
  readonly tapped = output<T>();

  private readonly tabList = viewChild.required("tabList", { read: TabList });

  /** The open tab's parts' tab list, which a part chosen is the only one to read: there is one while the open tab has several parts. */
  private readonly partList = viewChild.required("partList", {
    read: TabList,
  });

  protected readonly shownTabs = computed<readonly ShownTab<P>[]>(() =>
    this.tabs().map((tab, index) => ({
      key: tab.parts[0].id,
      id: `${this.shelfId}-tab-${String(index)}`,
      name: tab.name,
      icon: tab.icon,
    })),
  );

  /** The place of the open tab among the tabs: the one holding the open part. */
  private readonly openIndex = computed(() =>
    this.tabs().findIndex((tab) =>
      tab.parts.some((part) => part.id === this.part()),
    ),
  );

  /** The open tab, as the shelf shows it, or undefined where no tab holds the open part. */
  protected readonly openTab = computed(
    () => this.shownTabs()[this.openIndex()],
  );

  /** The open tab's parts, each a tab of its own, where it has several; none where it has 1. */
  protected readonly partTabs = computed<readonly ShownPart<P>[]>(() => {
    const parts = this.tabs()[this.openIndex()]?.parts ?? [];
    return parts.length > 1
      ? parts.map((part, index) => ({
          ...part,
          tabId: `${this.shelfId}-part-${String(index)}`,
        }))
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

  /** The open part's name, which names its grid of tiles. */
  protected readonly partName = computed(
    () =>
      this.tabs()
        .flatMap((tab) => tab.parts)
        .find((part) => part.id === this.part())?.name,
  );

  /** The place on the shelf of the first tile shown, which a page turned moves and another part opened puts back. */
  private readonly firstShown = linkedSignal({
    source: this.part,
    computation: () => 0,
  });

  private readonly pages = computed(() => pagesOf(this.tiles(), this.room()));

  /** The page shown: the one holding the first tile shown, or the last where the shelf has grown shorter. */
  private readonly shownPage = computed(() =>
    pageShowing(this.pages(), this.firstShown()),
  );

  /** The page shown's tiles, row by row, each with its picture. */
  protected readonly shownRows = computed<readonly (readonly ShownTile<T>[])[]>(
    () => {
      const pictureOf = this.pictureOf();
      return this.shownPage().rows.map((row) =>
        row.map((tile) => ({ ...tile, picture: pictureOf(tile.id) })),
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

  /** Asks for the first part of the tab Angular Aria's tab list chose, where it isn't open. */
  protected chooseTab(key: string | undefined): void {
    const open = this.openTab()?.key;
    if (key === open) return;
    // The list selected the tab as it was chosen. It goes back to the open
    // one until the game opens the part asked for, whose tab a new `part`
    // then selects, so a part the game doesn't open is never shown open.
    this.tabList().selectedTab.set(open);
    for (const tab of this.shownTabs()) {
      if (tab.key === key) this.opened.emit(tab.key);
    }
  }

  /** Asks for the part of the open tab Angular Aria's tab list chose, where it isn't open, as `chooseTab()` asks for a tab's. */
  protected choosePart(id: string | undefined): void {
    const open = this.part();
    if (id === open) return;
    this.partList().selectedTab.set(open);
    for (const part of this.partTabs()) {
      if (part.id === id) this.opened.emit(part.id);
    }
  }

  /** Shows a page, from 0, where the shelf has it. */
  protected show(index: number): void {
    const page = this.pages()[index];
    if (page) this.firstShown.set(page.first);
  }

  /** Shows the page a step back or on from the one shown, where there is one. */
  protected turn(step: -1 | 1): void {
    this.show(this.shownIndex() + step);
  }

  protected tap(tile: ShownTile<T>): void {
    this.tapped.emit(tile.id);
  }
}
