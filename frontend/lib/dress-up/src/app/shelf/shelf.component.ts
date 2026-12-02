import { Component, computed, input, output, viewChild } from "@angular/core";
import { Tab, TabList, Tabs } from "@angular/aria/tabs";
import { IconComponent, type IconName } from "@fz/ui/icon";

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

/** Describes a tab as the shelf shows it, by the first part's id, which Angular Aria's tab list knows it by. */
interface ShownTab {
  readonly key: string;
  /** The id of its element, which names the panel while it is open. */
  readonly id: string;
  readonly name: string;
  readonly icon: IconName;
}

/** Tells one shelf's ids apart from another's on the same page. */
let nextShelf = 0;

/**
 * Shows a dress-up game's shelf: a row of tabs, each an icon over its word,
 * the open one selected, over the open part's panel, which shows what the
 * game projects into it.
 *
 * It holds no part of its own: the game hands it the part that is open and
 * hears through `opened` which part a tab opens, its first, and opens it;
 * the tab chosen is selected only once the game has.
 *
 * The tabs are one stop, as Angular Aria's tab list makes them: the arrow
 * keys move between them, and the tab in focus opens. A tab opens in
 * silence, with nothing said through the announcer, since a screen reader
 * reads the tab in focus, selected.
 */
@Component({
  selector: "fz-shelf",
  imports: [IconComponent, Tab, TabList, Tabs],
  templateUrl: "./shelf.component.html",
  styleUrl: "./shelf.component.scss",
})
export class ShelfComponent<P extends string> {
  private readonly shelfId = `fz-shelf-${String(nextShelf++)}`;

  /** The shelf's tabs, in the order they stand. */
  readonly tabs = input.required<readonly ShelfTab<P>[]>();

  /** The part that is open, one of a tab's. */
  readonly part = input.required<P>();

  /** Emits the part a tab opens as it is chosen: its first, where it isn't the open tab. */
  readonly opened = output<P>();

  private readonly tabList = viewChild.required(TabList);

  protected readonly shownTabs = computed<readonly ShownTab[]>(() =>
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

  /** Asks for the first part of the tab Angular Aria's tab list chose, where it isn't open. */
  protected choose(key: string | undefined): void {
    const open = this.openTab()?.key;
    if (key === open) return;
    // The list selected the tab as it was chosen. It goes back to the open
    // one until the game opens the part asked for, whose tab a new `part`
    // then selects, so a part the game doesn't open is never shown open.
    this.tabList().selectedTab.set(open);
    const tab = this.tabs().find((each) => each.parts[0].id === key);
    if (tab) this.opened.emit(tab.parts[0].id);
  }
}
