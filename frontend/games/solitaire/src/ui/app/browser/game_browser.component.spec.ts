import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { GameBrowserComponent } from "./game_browser.component";
import { GameBrowserService } from "./game_browser.service";
import { GameDocumentationService } from "@/ui/app/help/game_documentation.service";
import { ConfirmService } from "@fz/ui/confirm";
import {
  configureUiTestBed,
  type UiHarness,
} from "../../../testing/ui/testbed";
import type { MockGameModelOverrides } from "../../../testing/ui/game_mock";
import { installFakeViewport, shellSpecProviders } from "@fz/game-ui/testing";
import {
  MemoryStorage,
  provideMemoryStorage,
  renderOnceFirst,
} from "@fz/ui/testing";
import {
  query,
  queryAll,
  queryRequired,
  queryText,
} from "../../../testing/dom";
import { isDialogOpen, pressEscape } from "../../../testing/dialog";
import { flushMicrotasks } from "../../../testing/async";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

/** A width with room for the list and the preview side by side. */
const WIDE = 1280;

/** A phone's width, which shows the list and the preview one at a time. */
const NARROW = 390;

/** How long typing pauses before the browser announces what it found. */
const TYPING_PAUSE_MS = 500;

describe("GameBrowserComponent", () => {
  let fixture: ComponentFixture<GameBrowserComponent>;
  let harness: UiHarness;
  let browser: GameBrowserService;

  // jsdom lays nothing out, so it has no scrolling to do.
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });

  afterAll(() => {
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  renderOnceFirst(async () => {
    await configureUiTestBed(GameBrowserComponent);
    TestBed.createComponent(GameBrowserComponent).detectChanges();
  }, shellSpecProviders());

  /** Builds the browser at a width, over a game in the given state. */
  async function build(
    width = WIDE,
    game: MockGameModelOverrides = {},
  ): Promise<void> {
    installFakeViewport(width);
    harness = await configureUiTestBed(GameBrowserComponent, game);
    fixture = TestBed.createComponent(GameBrowserComponent);
    browser = TestBed.inject(GameBrowserService);
    fixture.detectChanges();
  }

  /** Opens the browser and renders it. */
  async function open(): Promise<void> {
    await browser.open();
    fixture.detectChanges();
  }

  /** Returns the search field. */
  function searchField(): HTMLInputElement {
    return queryRequired(fixture, ".search-input", HTMLInputElement);
  }

  /** Types into the search field, replacing what was there. */
  function type(text: string): void {
    const field = searchField();
    field.value = text;
    field.dispatchEvent(new Event("input"));
    fixture.detectChanges();
  }

  /** Presses a key in the search field. */
  function press(key: string): void {
    searchField().dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  }

  /** Presses Ctrl and K on an element, returning the key press. */
  async function pressShortcut(target: HTMLElement): Promise<KeyboardEvent> {
    const event = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    fixture.detectChanges();
    await fixture.whenStable();
    return event;
  }

  /** Returns the listed games' names, as a screen reader hears them. */
  function listed(): string[] {
    return queryAll(fixture, '[role="option"]').map(
      (row) => row.getAttribute("aria-label") ?? "",
    );
  }

  /** Returns the row the search field points at, by its accessible name. */
  function active(): string | null {
    const id = searchField().getAttribute("aria-activedescendant");
    return id
      ? (query(fixture, `#${id}`)?.getAttribute("aria-label") ?? null)
      : null;
  }

  /** Returns the row whose accessible name starts with the given name. */
  function row(name: string): HTMLElement {
    const found = queryAll(fixture, '[role="option"]').find((r) =>
      r.getAttribute("aria-label")?.startsWith(name),
    );
    if (!found) throw new Error(`No row is named ${name}.`);
    return found;
  }

  /** Clicks a filter chip by its label. */
  function chip(label: string): HTMLButtonElement {
    const found = queryAll<HTMLButtonElement>(fixture, ".chip").find(
      (c) => c.textContent.trim() === label,
    );
    if (!found) throw new Error(`No filter is labelled ${label}.`);
    return found;
  }

  /** Returns a choice of a rule in the preview, by its label. */
  function segment(label: string): HTMLElement {
    const found = queryAll(fixture, ".segment").find(
      (b) => b.textContent.trim() === label,
    );
    if (!found) throw new Error(`No choice is labelled ${label}.`);
    return found;
  }

  /** Clicks something and lets the action it starts finish. */
  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await flushMicrotasks();
    fixture.detectChanges();
  }

  describe("opening", () => {
    beforeEach(() => build());

    it("stays closed until opened", () => {
      expect(isDialogOpen(fixture)).toBe(false);
    });

    it("puts focus in the search field", async () => {
      await open();

      expect(document.activeElement).toBe(searchField());
    });

    it("lists every game, family by family", async () => {
      await open();

      const headings = queryAll(fixture, ".section-heading").map((h) =>
        h.textContent.trim(),
      );

      expect(headings).toEqual(["Test builders", "Test cells"]);
    });

    it("says the search covers every game", async () => {
      await open();

      expect(searchField().placeholder).toBe("Search 3 games");
    });

    it("leaves the scrolling list out of the tab order", async () => {
      await open();

      expect(query(fixture, ".list-pane")?.getAttribute("tabindex")).toBe("-1");
    });

    it("starts on the game on the table", async () => {
      await open();

      expect(active()).toBe("Klondike, Easy to Medium, playing now");
    });

    it("shows a range of difficulties with a dash", async () => {
      await open();

      expect(queryText(fixture, ".row .difficulty")).toBe("Easy–Medium");
    });

    it("shows the game on the table in the preview", async () => {
      await open();

      expect(queryText(fixture, ".title")).toBe("Klondike");
    });

    it("clears a search left from before", async () => {
      await open();
      type("free");
      browser.close();
      fixture.detectChanges();

      await open();

      expect(searchField().value).toBe("");
    });
  });

  describe("searching", () => {
    beforeEach(async () => {
      await build();
      await open();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows the shortcut that opens it in the empty field", () => {
      expect(queryText(fixture, ".search-shortcut")).toBe("Ctrl K");
    });

    it("drops the shortcut once the player types", () => {
      type("free");

      expect(query(fixture, ".search-shortcut")).toBeNull();
    });

    it("narrows the list to the matches", () => {
      type("free");

      expect(listed()).toEqual(["FreeCell, Hard, 2 decks"]);
    });

    it("points the search field at the best match", () => {
      type("free");

      expect(active()).toBe("FreeCell, Hard, 2 decks");
    });

    it("marks where the name matched", () => {
      type("cell");

      expect(queryText(fixture, ".row-name mark")).toBe("Cell");
    });

    it("moves down the list with the arrow keys", () => {
      press("ArrowDown");

      expect(active()).toBe("Test Nearly Won, variant of Klondike, Easy");
    });

    it("stops at the top of the list", () => {
      type("");
      press("ArrowUp");

      expect(active()).toBe("Klondike, Easy to Medium, playing now");
    });

    it("stops at the bottom of the list", () => {
      press("ArrowDown");
      press("ArrowDown");

      press("ArrowDown");

      expect(active()).toBe("FreeCell, Hard, 2 decks");
    });

    it("clears the search on a first Escape, and stays open", () => {
      type("free");

      press("Escape");

      expect(searchField().value).toBe("");
      expect(isDialogOpen(fixture)).toBe(true);
    });

    it("closes on Escape once the search is clear", () => {
      pressEscape();
      fixture.detectChanges();

      expect(browser.isOpen()).toBe(false);
    });

    it("says so when nothing matches", () => {
      type("xyzzy");

      expect(queryText(fixture, ".empty-message")).toContain("xyzzy");
    });

    it("shows every game again from an empty search", async () => {
      type("xyzzy");

      await click(queryRequired(fixture, ".empty .fz-button"));

      expect(listed()).toHaveLength(3);
    });

    it("announces how many games match once typing pauses", () => {
      vi.useFakeTimers();
      type("free");

      vi.advanceTimersByTime(TYPING_PAUSE_MS);
      fixture.detectChanges();

      expect(queryText(fixture, '[aria-live="polite"]')).toBe("1 game.");
    });

    it("falls silent once the search is cleared", () => {
      vi.useFakeTimers();
      type("free");
      vi.advanceTimersByTime(TYPING_PAUSE_MS);
      fixture.detectChanges();
      expect(queryText(fixture, '[aria-live="polite"]')).toBe("1 game.");

      type("");
      vi.advanceTimersByTime(TYPING_PAUSE_MS);
      fixture.detectChanges();

      expect(queryText(fixture, '[aria-live="polite"]')).toBe("");
    });

    it("announces from inside the dialog, which hides the page behind it", () => {
      expect(query(fixture, 'dialog [aria-live="polite"]')).not.toBeNull();
    });
  });

  describe("its shortcut, pressed while open", () => {
    beforeEach(async () => {
      await build();
      await open();
    });

    it("takes focus back to the search field", async () => {
      const list = queryRequired(fixture, ".list-pane");
      list.focus();

      await pressShortcut(list);

      expect(document.activeElement).toBe(searchField());
    });

    it("selects the search, so typing replaces it", async () => {
      type("free");

      await pressShortcut(queryRequired(fixture, ".list-pane"));

      const field = searchField();
      expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4]);
    });

    it("keeps the key from the web browser's own use of it", async () => {
      const event = await pressShortcut(searchField());

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe("filtering", () => {
    beforeEach(async () => {
      await build();
      await open();
    });

    it("keeps the games a chosen filter allows", async () => {
      await click(chip("Hard"));

      expect(listed()).toEqual(["FreeCell, Hard, 2 decks"]);
    });

    it("says which filters are on", async () => {
      await click(chip("Hard"));

      expect(chip("Hard").getAttribute("aria-pressed")).toBe("true");
    });

    it("widens the list for a second choice of the same facet", async () => {
      await click(chip("Hard"));

      await click(chip("Easy"));

      expect(listed()).toHaveLength(3);
    });

    it("turns every filter off with Clear", async () => {
      await click(chip("Hard"));

      await click(chip("Clear"));

      expect(listed()).toHaveLength(3);
    });

    it("offers Clear only while a filter is on", () => {
      expect(query(fixture, ".chip-clear")).toBeNull();
    });

    it("keeps each facet's chips together, so they wrap as one", () => {
      const groups = queryAll(fixture, ".filter-group").map((group) =>
        Array.from(group.querySelectorAll(".chip"), (c) =>
          c.textContent.trim(),
        ),
      );

      expect(groups).toEqual([
        ["Easy", "Medium", "Hard"],
        ["1 deck", "2 decks"],
        ["All cards visible"],
      ]);
    });
  });

  describe("recent games", () => {
    it("lists them once there are two", async () => {
      storage.setItem(
        "fsolitaire-recent-games",
        JSON.stringify([{ gameId: "freecell", values: {} }]),
      );
      await build();
      TestBed.tick();
      await open();

      const headings = queryAll(fixture, ".section-heading").map((h) =>
        h.textContent.trim(),
      );

      expect(headings[0]).toBe("Recent");
    });

    it("leaves them out while a filter is on", async () => {
      storage.setItem(
        "fsolitaire-recent-games",
        JSON.stringify([{ gameId: "freecell", values: {} }]),
      );
      await build();
      TestBed.tick();
      await open();

      await click(chip("Hard"));

      expect(listed()).toEqual(["FreeCell, Hard, 2 decks"]);
    });

    it("names the rules a recent game was played by", async () => {
      storage.setItem(
        "fsolitaire-recent-games",
        JSON.stringify([{ gameId: "freecell", values: {} }]),
      );
      await build();
      TestBed.tick();
      await open();

      expect(queryText(fixture, ".row-rules")).toBe("· Draw 3");
    });

    it("says the rules a recent game was played by in its name", async () => {
      storage.setItem(
        "fsolitaire-recent-games",
        JSON.stringify([{ gameId: "freecell", values: {} }]),
      );
      await build();
      TestBed.tick();
      await open();

      expect(listed()[0]).toBe("Klondike, Draw 3, Medium, playing now");
    });
  });

  describe("playing", () => {
    it("plays the best match on Enter, and closes", async () => {
      await build();
      await open();
      type("free");

      press("Enter");
      await flushMicrotasks();

      expect(harness.catalog.catalog.selectedId()).toBe("freecell");
      expect(browser.isOpen()).toBe(false);
    });

    it("plays a game on a double click", async () => {
      await build();
      await open();

      row("FreeCell").dispatchEvent(new MouseEvent("dblclick"));
      await flushMicrotasks();

      expect(harness.catalog.catalog.selectedId()).toBe("freecell");
    });

    it("plays a named variant by the rules that make it", async () => {
      await build();
      await open();
      await click(row("Test Nearly Won"));

      await click(queryRequired(fixture, ".btn-play"));

      expect(harness.catalog.catalog.optionValues()["almostWin"]).toBe(1);
    });

    it("offers to deal afresh once a rule is changed in the preview", async () => {
      await build();
      await open();

      await click(segment("Draw 1"));

      expect(queryText(fixture, ".btn-play")).toBe("Deal with these rules");
    });

    it("plays a game by the rules changed in the preview", async () => {
      await build();
      await open();
      await click(segment("Draw 1"));

      await click(queryRequired(fixture, ".btn-play"));

      expect(harness.catalog.catalog.optionValues()["drawCount"]).toBe(1);
    });

    it("offers to keep playing the game on the table", async () => {
      await build();
      await open();

      expect(queryText(fixture, ".btn-play")).toBe("Keep playing");
    });

    it("just closes when the game on the table is kept", async () => {
      await build(WIDE, { moves: 4 });
      await open();

      await click(queryRequired(fixture, ".btn-play"));

      expect(browser.isOpen()).toBe(false);
      expect(harness.catalog.load).not.toHaveBeenCalled();
    });

    it("stays open when the player keeps the game under way", async () => {
      await build(WIDE, { moves: 4 });
      await open();
      await click(row("FreeCell"));
      await click(queryRequired(fixture, ".btn-play"));

      TestBed.inject(ConfirmService).cancel();
      await flushMicrotasks();

      expect(browser.isOpen()).toBe(true);
      expect(harness.catalog.catalog.selectedId()).toBe("klondike");
    });

    it("opens the rules of the game in the preview", async () => {
      await build();
      await open();
      await click(row("FreeCell"));

      await click(queryRequired(fixture, ".actions .fz-button-secondary"));

      expect(TestBed.inject(GameDocumentationService).shownGameId()).toBe(
        "freecell",
      );
    });
  });

  describe("the preview", () => {
    beforeEach(async () => {
      await build();
      await open();
    });

    it("gives the goal from the game's rules page", () => {
      expect(queryText(fixture, ".overview")).toBe(
        "Move every card to the foundations.",
      );
    });

    it("offers the rules a player picks, and not the development aids", () => {
      const labels = queryAll(fixture, "app-option-group .setting-label").map(
        (label) => label.textContent.trim(),
      );

      expect(labels).toEqual(["Draw Mode"]);
    });

    it("follows the row the player moves to", () => {
      press("ArrowDown");

      expect(queryText(fixture, ".title")).toBe("Test Nearly Won");
    });

    it("offers no back button beside the list", () => {
      expect(query(fixture, ".btn-back")).toBeNull();
    });
  });

  describe("on a narrow screen", () => {
    beforeEach(async () => {
      await build(NARROW);
      await open();
    });

    it("leaves focus out of the search field, keeping the keyboard away", () => {
      expect(document.activeElement).not.toBe(searchField());
    });

    it("shows a tapped game as a page of its own", async () => {
      await click(row("FreeCell"));

      expect(
        queryRequired(fixture, ".browser").classList.contains("showing-detail"),
      ).toBe(true);
    });

    it("moves focus to the game's name on showing it", async () => {
      await click(row("FreeCell"));
      await fixture.whenStable();

      expect(document.activeElement).toBe(queryRequired(fixture, ".title"));
    });

    it("goes back to the list with the back button", async () => {
      await click(row("FreeCell"));

      await click(queryRequired(fixture, ".btn-back"));

      expect(
        queryRequired(fixture, ".browser").classList.contains("showing-detail"),
      ).toBe(false);
    });

    it("goes back from a preview to the search on its shortcut", async () => {
      await click(row("FreeCell"));

      await pressShortcut(queryRequired(fixture, ".title"));

      expect(document.activeElement).toBe(searchField());
    });

    it("goes back to the list on Escape, rather than closing", async () => {
      await click(row("FreeCell"));

      pressEscape();
      fixture.detectChanges();

      expect(browser.isOpen()).toBe(true);
      expect(
        queryRequired(fixture, ".browser").classList.contains("showing-detail"),
      ).toBe(false);
    });

    it("opens again where the browser closes it at the Escape that goes back to the list", async () => {
      await click(row("FreeCell"));
      const dialog = queryRequired(fixture, "dialog", HTMLDialogElement);

      // What a browser does at an Escape it lets no page refuse, as the one
      // here is straight after another on the game's rules.
      dialog.dispatchEvent(new Event("cancel", { cancelable: false }));
      dialog.close();
      await fixture.whenStable();

      expect(isDialogOpen(fixture)).toBe(true);
      expect(document.activeElement).toBe(
        queryRequired(fixture, ".browser-title"),
      );
    });
  });
});
