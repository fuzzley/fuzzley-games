import {
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
  viewChildren,
} from "@angular/core";
import { Grid, GridCell, GridCellWidget, GridRow } from "@angular/aria/grid";
import { Tab, TabList, Tabs } from "@angular/aria/tabs";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { type PageRoom, pageShowing, pagesOf } from "../../view/tiles/pages";

/** Describes a part of a shelf, such as a slot: what one set of tiles offers, by its id and its name. */
export interface ShelfPart<P extends string> {
  readonly id: P;
  readonly name: string;
  /**
   * The words a click on one of its tiles shows where the game keeps the
   * part as it is, such as "Hat stays as is": its tiles shake at a click and
   * still emit, for the game to refuse, and its tab shows a lock, as the
   * shelf's tab does where every part of it is kept.
   */
  readonly kept?: string;
}

/** Describes a tab of a shelf: its name, its icon and its parts, the first of which it opens. */
export interface ShelfTab<P extends string> {
  readonly name: string;
  readonly icon: IconName;
  readonly parts: readonly [ShelfPart<P>, ...ShelfPart<P>[]];
}

/** Describes a style's mark, which a tile shows beside its word, such as `style-sunny` beside "Sunny". */
export interface StyleMark {
  readonly icon: IconName;
  readonly word: string;
}

/** Describes a thing's tile on the open part's shelf. */
export interface ThingTile<T extends string> {
  readonly kind: "thing";
  readonly id: T;
  /** The word a player reads on it, which names it. */
  readonly name: string;
  /** Whether the open part holds it. */
  readonly worn: boolean;
  /** Whether it is a gift to come: not yet the player's to wear. */
  readonly locked: boolean;
  /** The marks of its styles, each shown beside its word: none where the game shows none. */
  readonly marks: readonly StyleMark[];
}

/** Describes the tile that empties the open part, worn while it holds nothing, which the game offers where the part may be bare. */
export interface NothingTile {
  readonly kind: "nothing";
  readonly worn: boolean;
}

/** Describes a tile of the open part: a thing's, or Nothing. */
export type ShelfTile<T extends string> = ThingTile<T> | NothingTile;

/** Describes a tab as the shelf shows it, by its first part's id, which Angular Aria's tab list knows it by. */
interface ShownTab<P extends string> {
  readonly key: P;
  /** The id of its element, which names the panel while it is open. */
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
  /** Whether the game keeps every part of it, which shows a lock. */
  readonly locked: boolean;
  /** What names it, its name read as locked where it is. */
  readonly label: string;
}

/** Describes a part of the open tab as the shelf shows it, a tab of its own where the open tab has several. */
interface ShownPart<P extends string> extends ShelfPart<P> {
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

/** Describes the answer a tile shows to a click on it refused: its shake, and the words that cover its name. */
interface Refused {
  readonly shake: Shake;
  readonly words: string;
}

/** Describes a thing's tile on the page shown, with its picture, where one is made, whether it is refused, a gift to come or on a part the game keeps, and its answer while it shows. */
interface ShownThing<T extends string> extends ThingTile<T> {
  readonly key: string;
  /** What names it: its name, then its marks' words, then whether it is a gift to come. */
  readonly label: string;
  readonly picture: string | undefined;
  readonly refused: boolean;
  readonly answer: Refused | null;
}

/**
 * Which of two shakes a refused tile plays: alike but for their names, a
 * click playing the other of the two from the one before, so each click
 * starts a shake afresh.
 */
type Shake = "a" | "b";

/** Describes the answer to the last click on a refused tile: its key, and the answer it shows. */
interface Refusal extends Refused {
  readonly key: string;
}

/** Describes the Nothing tile on the page shown, whether it is refused, on a part the game keeps, and its answer while it shows. */
interface ShownNothing extends NothingTile {
  readonly key: string;
  readonly refused: boolean;
  readonly answer: Refused | null;
}

/** Describes a tile on the page shown. */
type ShownTile<T extends string> = ShownThing<T> | ShownNothing;

/** How long a refused tile shows its words once it is clicked, in ms. */
const REFUSAL_MS = 2000;

/** The words a gift to come shows as it is clicked. */
const GIFT_WORDS = "A gift to come";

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
 * Shows the game's shelf: a row of tabs, each an icon over its word,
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
 * changes; and says through `turned` which page a dot or an arrow shows,
 * for the game to sound.
 *
 * A tile shows its thing worn with a ring and a check, and says so
 * (`aria-pressed`). A locked one, a gift to come, shows a gift box, its
 * name dimmed, and says so in its name; a click on it shakes it and shows
 * "A gift to come", and still emits its thing, for the game to refuse. A
 * part the game keeps as it is, as a visitor keeps its hat, shows a lock
 * on its tab, read as locked, as the tab of a shelf all of whose parts are
 * kept does, and its tiles' grid is read as locked; each of its tiles,
 * Nothing too, is dimmed, and a click on it shakes it and shows the part's
 * words, such as "Hat stays as is", and still emits. A thing's styles show as marks beside their words.
 *
 * The tabs and the parts are a stop each, as Angular Aria's tab list makes
 * them: the arrow keys move between them, and the one in focus opens. A
 * tab opens in silence, with nothing said through the announcer, since a
 * screen reader reads the tab in focus, selected. The page's tiles are a
 * stop, a grid the arrow keys move through, the page's last tile on a row
 * leading to the next row's first.
 */
@Component({
  selector: "app-shelf",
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
  private readonly shelfId = `shelf-${String(nextShelf++)}`;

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

  /** Emits the id of the thing whose tile is clicked, locked or not, or null for Nothing. */
  readonly tapped = output<T | null>();

  /** Emits the place of the page a dot or an arrow shows, from 0, and nothing for an arrow dimmed, which shows no other. */
  readonly turned = output<number>();

  /** The answer to the last click on a refused tile, while it shows: none once another part opens or a page turns. */
  private readonly refusal = linkedSignal<P, Refusal | null>({
    source: this.part,
    computation: () => null,
  });

  private refusalTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.refusalTimer);
    });
  }

  private readonly tabList = viewChild.required("tabList", { read: TabList });

  /** The page's tiles, each the widget in a cell of the grid. */
  private readonly tileWidgets = viewChildren(GridCellWidget);

  /** The open tab's parts' tab list, which a part chosen is the only one to read: there is one while the open tab has several parts. */
  private readonly partList = viewChild.required("partList", {
    read: TabList,
  });

  protected readonly shownTabs = computed<readonly ShownTab<P>[]>(() =>
    this.tabs().map((tab, index) => {
      const locked = tab.parts.every((part) => part.kept !== undefined);
      return {
        key: tab.parts[0].id,
        id: `${this.shelfId}-tab-${String(index)}`,
        name: tab.name,
        icon: tab.icon,
        locked,
        label: phrase(tab.name, locked && "locked"),
      };
    }),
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
      ? parts.map((part, index) => {
          const locked = part.kept !== undefined;
          return {
            ...part,
            tabId: `${this.shelfId}-part-${String(index)}`,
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

  /** The open part, as the game hands it in, or undefined where no tab holds it. */
  private readonly openPart = computed(() =>
    this.tabs()
      .flatMap((tab) => tab.parts)
      .find((part) => part.id === this.part()),
  );

  /** The open part's name, which names its grid of tiles, read as locked where the game keeps the part, as its tab is. */
  protected readonly partName = computed(() => {
    const part = this.openPart();
    if (part === undefined) return undefined;
    return phrase(part.name, part.kept !== undefined && "locked");
  });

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

  /** The page shown's tiles, row by row, each thing's with its picture. */
  protected readonly shownRows = computed<readonly (readonly ShownTile<T>[])[]>(
    () => {
      const pictureOf = this.pictureOf();
      const refusal = this.refusal();
      const kept = this.openPart()?.kept !== undefined;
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
                picture: pictureOf(tile.id),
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

  /**
   * Moves the focus to the page's tiles, on the one the grid's single stop
   * in the tab order rests on, for a control of the game's over the tiles,
   * such as Shake off, that leaves the page with the focus on it.
   *
   * Call it while the shelf shows the tiles to focus: the grid sets its
   * stop as it renders, so in the handler that opens another part or page
   * it focuses a tile about to leave, or none.
   */
  focusTiles(): void {
    this.tileWidgets()
      .find((widget) => widget.active())
      ?.element.focus();
  }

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

  /** Shows a page, from 0, where the shelf has it, takes away the answer to a locked tile's click, and says which it shows. */
  protected show(index: number): void {
    const page = this.pages()[index];
    if (page) {
      this.firstShown.set(page.first);
      this.refusal.set(null);
      this.turned.emit(index);
    }
  }

  /** Shows the page a step back or on from the one shown, where there is one. */
  protected turn(step: -1 | 1): void {
    this.show(this.shownIndex() + step);
  }

  /** Emits the thing of a tile clicked, or null for Nothing, and answers a refused one's click with its shake and words: a gift to come's, or those of the part the game keeps. */
  protected tap(tile: ShownTile<T>): void {
    if (tile.refused) {
      const kept = this.openPart()?.kept;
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
    this.tapped.emit(tile.kind === "nothing" ? null : tile.id);
  }
}

/**
 * Returns the words that name a tab or a tile, its name first, joined as
 * one phrase, "Bow, Fancy, Silly" or "Tray, a gift to come", leaving out
 * what is false: one string, as a browser reads it, where words in parts
 * of their own may read with a space before each comma.
 */
function phrase(...words: readonly (string | false)[]): string {
  return words.filter((word) => word !== false).join(", ");
}
