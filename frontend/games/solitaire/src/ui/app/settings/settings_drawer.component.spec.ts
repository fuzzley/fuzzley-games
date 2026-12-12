import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { BugReportService } from "@fz/game-ui/bug_report";
import { BUILD_INFO } from "@fz/game-ui/build_info";
import { DEBUG_MENU } from "@fz/game-ui/debug_menu";
import { REPORT_WAIT, installCompressionStreams } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { ThemeService } from "@fz/ui/theme";
import { SettingsDrawerComponent } from "./settings_drawer.component";
import { DebugPanelComponent } from "./debug_panel.component";
import { GameDocumentationService } from "@/ui/app/help/game_documentation.service";
import { RecentGamesService } from "@/ui/app/browser/recent_games.service";
import { renderOnceFirst } from "@fz/ui/testing";
import {
  configureUiTestBed,
  type UiHarness,
} from "../../../testing/ui/testbed";
import { specProviders } from "../../../testing/spec_providers";
import {
  clickElement,
  query,
  queryAll,
  queryRequired,
  queryText,
} from "../../../testing/dom";
import { flushMicrotasks } from "../../../testing/async";
import {
  clickBackdrop,
  isDialogOpen,
  pressEscape,
} from "../../../testing/dialog";
import { within } from "@testing-library/dom";
import { DESKTOP_CARD_DECKS } from "@/engine/render/deck/card_deck";
import { CARD_BACKS } from "@/engine/render/deck/card_back";

describe("SettingsDrawerComponent", () => {
  let fixture: ComponentFixture<SettingsDrawerComponent>;
  let harness: UiHarness;

  // A report started packs the game for its link.
  installCompressionStreams();

  /** Takes the palette the drawer puts on the page off it, for the next test. */
  function clearPage(): void {
    delete document.documentElement.dataset["theme"];
  }

  renderOnceFirst(async () => {
    await configureUiTestBed(SettingsDrawerComponent);
    TestBed.createComponent(SettingsDrawerComponent).detectChanges();
    clearPage();
  }, specProviders());

  beforeEach(async () => {
    harness = await configureUiTestBed(SettingsDrawerComponent);
    TestBed.overrideProvider(BUILD_INFO, {
      useValue: { commit: "549c93a", buildTime: "2031-06-15T09:30:00.000Z" },
    });

    fixture = TestBed.createComponent(SettingsDrawerComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    clearPage();
  });

  /** Opens the drawer and renders it. */
  function openDrawer(): void {
    fixture.componentRef.setInput("open", true);
    fixture.detectChanges();
  }

  /** Watches the drawer's close request. */
  function onClose(): ReturnType<typeof vi.fn> {
    const spy = vi.fn();
    fixture.componentInstance.closed.subscribe(spy);
    return spy;
  }

  /** Returns the drawer's own rule buttons, excluding the debug panel's. */
  function ruleButtons(): HTMLElement[] {
    return queryAll(fixture, "app-option-group.rule .segment");
  }

  describe("showing and hiding", () => {
    it("stays closed until asked to open", () => {
      expect(isDialogOpen(fixture)).toBe(false);
    });

    it("opens when the open input is set", () => {
      openDrawer();

      expect(isDialogOpen(fixture)).toBe(true);
    });

    it("asks to close when the close button is clicked", () => {
      openDrawer();
      const closed = onClose();

      clickElement(fixture, "button[aria-label='Close settings']");

      expect(closed).toHaveBeenCalledOnce();
    });

    it("asks to close when the backdrop is clicked", () => {
      openDrawer();
      const closed = onClose();

      clickBackdrop(fixture);

      expect(closed).toHaveBeenCalledOnce();
    });

    it("asks to close on Escape", () => {
      openDrawer();
      const closed = onClose();

      pressEscape();

      expect(closed).toHaveBeenCalledOnce();
    });
  });

  describe("the game's rules", () => {
    it("renders whichever ones the game on the table offers", () => {
      openDrawer();

      expect(ruleButtons().map((button) => button.textContent.trim())).toEqual([
        "Draw 1",
        "Draw 3",
      ]);
    });

    it("marks the chosen one as checked, not merely highlighted", () => {
      openDrawer();

      expect(ruleButtons()[1].getAttribute("aria-checked")).toBe("true");
    });

    it("changes the rule when another choice is clicked", async () => {
      openDrawer();

      ruleButtons()[0].click();
      await flushMicrotasks();

      expect(harness.catalog.setOption).toHaveBeenCalledWith("drawCount", 1);
    });
  });

  describe("the card back", () => {
    it("changes when one is picked", () => {
      openDrawer();

      clickElement(fixture, ".card-back-selector button:nth-child(2)");

      expect(harness.presentation.cardBackStyle()).toBe("card-back-red");
    });

    it("marks the chosen one as checked", () => {
      openDrawer();

      clickElement(fixture, ".card-back-selector button:nth-child(2)");
      fixture.detectChanges();

      expect(
        queryAll(fixture, ".card-back-selector button")[1].getAttribute(
          "aria-checked",
        ),
      ).toBe("true");
    });

    it("offers every back, by name, whatever cards are drawn", () => {
      harness.presentation.cardStyle.set("mobile");
      openDrawer();

      const names = queryAll(fixture, ".card-back-selector button").map(
        (button) => button.textContent.trim(),
      );

      expect(names).toEqual(CARD_BACKS.map((back) => back.name));
    });

    it("lets the card artwork's back be picked on its own", () => {
      openDrawer();

      clickElement(fixture, ".card-back-selector button:nth-child(3)");

      expect(harness.presentation.cardBackStyle()).toBe(
        "card-back-classic-blue",
      );
    });
  });

  describe("the table's arrangement", () => {
    /** Returns the labels of a group's buttons, in the order offered. */
    function labels(group: string): (string | undefined)[] {
      return buttons(group).map((button) => button.textContent.trim());
    }

    /** Returns a group's buttons, in the order offered. */
    function buttons(group: string): HTMLElement[] {
      return queryAll(fixture, `app-option-group.${group} .segment`);
    }

    /** Returns the line describing a group's checked choice. */
    function description(group: string): string {
      return queryText(fixture, `app-option-group.${group} .setting-desc`);
    }

    it("offers Auto, Top and Bottom for the piles", () => {
      openDrawer();

      expect(labels("piles")).toEqual(["Auto", "Top", "Bottom"]);
    });

    it("offers Auto, Left and Right for the stock's side", () => {
      openDrawer();

      expect(labels("stock-side")).toEqual(["Auto", "Left", "Right"]);
    });

    it("checks Auto for both until the player picks", () => {
      openDrawer();

      expect(
        ["piles", "stock-side"].map((group) =>
          buttons(group)[0].getAttribute("aria-checked"),
        ),
      ).toEqual(["true", "true"]);
    });

    it("moves the piles when a place is picked", () => {
      openDrawer();

      buttons("piles")[2].click();

      expect(harness.presentation.piles()).toBe("bottom");
    });

    it("moves the stock when a side is picked", () => {
      openDrawer();

      buttons("stock-side")[1].click();

      expect(harness.presentation.stockSide()).toBe("left");
    });

    it("describes Auto by what it picks on a larger screen", () => {
      openDrawer();

      expect(description("piles")).toBe(
        "Bottom on a phone and Top on a larger screen, so Top here.",
      );
    });

    it("describes Auto by what it picks on a phone", () => {
      harness.presentation.formFactor.set("phone-landscape");
      openDrawer();

      expect(description("stock-side")).toBe(
        "Right on a phone and Left on a larger screen, so Right here.",
      );
    });

    it("describes a place the player picked in the game's words", () => {
      harness.presentation.piles.set("top");
      openDrawer();

      expect(description("piles")).toBe(
        "Puts the stock and foundations at the top.",
      );
    });

    it("describes a side the player picked in the game's words", () => {
      harness.presentation.stockSide.set("left");
      openDrawer();

      expect(description("stock-side")).toBe(
        "Puts the stock on the left. On a phone, the buttons are on the other side.",
      );
    });

    it("names the side setting after the game's side pile", () => {
      openDrawer();

      expect(
        queryText(fixture, "app-option-group.stock-side .setting-label"),
      ).toBe("Stock side");
    });

    it("offers only the piles in a game without a side pile", () => {
      harness.catalog.select("yukon");
      openDrawer();

      expect(
        ["piles", "stock-side"].map(
          (group) => query(fixture, `app-option-group.${group}`) !== null,
        ),
      ).toEqual([true, false]);
    });

    it("names the piles of a game without a side pile in its words", () => {
      harness.presentation.piles.set("bottom");
      harness.catalog.select("yukon");
      openDrawer();

      expect(description("piles")).toBe("Puts the foundations at the bottom.");
    });

    it.each(["phone-portrait", "phone-landscape"] as const)(
      "offers both on a %s screen too",
      (formFactor) => {
        harness.presentation.formFactor.set(formFactor);
        openDrawer();

        expect(
          ["piles", "stock-side"].map(
            (group) => query(fixture, `app-option-group.${group}`) !== null,
          ),
        ).toEqual([true, true]);
      },
    );

    it("offers neither in a game without arranged grids", () => {
      harness.catalog.select("freecell");
      openDrawer();

      expect(
        ["piles", "stock-side"].map((group) =>
          query(fixture, `app-option-group.${group}`),
        ),
      ).toEqual([null, null]);
    });
  });

  describe("the card style", () => {
    /** Returns the style buttons, in the order they are offered. */
    function styleButtons(): HTMLElement[] {
      return queryAll(fixture, "app-option-group.card-style .segment");
    }

    /** Returns the line describing the style that is checked. */
    function styleDescription(): string {
      return queryText(fixture, "app-option-group.card-style .setting-desc");
    }

    it("offers auto, mobile and desktop cards", () => {
      openDrawer();

      expect(styleButtons().map((button) => button.textContent.trim())).toEqual(
        ["Auto", "Mobile", "Desktop"],
      );
    });

    it("checks the style the player has", () => {
      harness.presentation.cardStyle.set("desktop");
      openDrawer();

      expect(
        styleButtons().map((button) => button.getAttribute("aria-checked")),
      ).toEqual(["false", "false", "true"]);
    });

    it("changes when one is picked", () => {
      openDrawer();

      styleButtons()[1].click();

      expect(harness.presentation.cardStyle()).toBe("mobile");
    });

    it("describes the style that is checked", () => {
      openDrawer();
      const autoDescription = styleDescription();

      harness.presentation.cardStyle.set("mobile");
      fixture.detectChanges();

      expect(styleDescription()).not.toBe(autoDescription);
    });
  });

  describe("the desktop decks", () => {
    /** Returns the deck buttons, in the order they are offered. */
    function deckButtons(): Element[] {
      return queryAll(fixture, ".card-deck-selector button");
    }

    it("offers every desktop deck", () => {
      openDrawer();

      expect(deckButtons().length).toBe(DESKTOP_CARD_DECKS.length);
    });

    it("changes when one is picked", () => {
      openDrawer();

      clickElement(fixture, ".card-deck-selector button:nth-child(1)");

      expect(harness.presentation.desktopCardDeck()).toBe(
        DESKTOP_CARD_DECKS[0].id,
      );
    });

    it("marks the chosen one as checked", () => {
      openDrawer();

      clickElement(fixture, ".card-deck-selector button:nth-child(1)");
      fixture.detectChanges();

      expect(
        deckButtons().map((button) => button.getAttribute("aria-checked")),
      ).toEqual(["true", "false", "false"]);
    });

    it("draws a preview no two decks share", () => {
      openDrawer();

      // The preview alone tells the decks apart, so no two may draw the same.
      const previews = deckButtons().map(
        (button) => button.querySelector(".card-deck-preview")?.innerHTML,
      );

      expect(new Set(previews).size).toBe(previews.length);
    });

    it("lays the preview's two cards side by side", () => {
      openDrawer();

      const strips = deckButtons().map((button) =>
        [...button.querySelectorAll("svg > g")].map((strip) =>
          strip.getAttribute("transform"),
        ),
      );

      expect(new Set(strips.map((deck) => deck.join()))).toEqual(
        new Set(["translate(0 0),translate(72 0)"]),
      );
    });

    it("marks as many cards in the preview as the deck marks", () => {
      openDrawer();

      const pipCounts = deckButtons().map(
        (button) => button.querySelectorAll(".card-deck-preview-pip").length,
      );

      // None, the court alone, then both cards in the preview.
      expect(pipCounts).toEqual([0, 1, 2]);
    });

    it("marks the deck being fetched as busy", () => {
      harness.presentation.pendingCardDeck.set("classic");
      openDrawer();

      // A deck can take seconds to load, so the drawer says it is on its way.
      expect(
        deckButtons().map((button) => button.getAttribute("aria-busy")),
      ).toEqual(["true", "false", "false"]);
    });

    it("shows a spinner beside the deck being fetched, and no other", () => {
      harness.presentation.pendingCardDeck.set("classic");
      openDrawer();

      const spinners = deckButtons().map(
        (button) => button.querySelectorAll(".card-deck-spinner").length,
      );
      expect(spinners).toEqual([1, 0, 0]);
    });

    it("waits on nothing when the table is up to date", () => {
      openDrawer();

      expect(queryAll(fixture, ".card-deck-spinner")).toEqual([]);
    });

    it("says why the deck on the table is not the one chosen", () => {
      harness.presentation.cardDeckProblem.set("Couldn't load Classic.");
      openDrawer();

      expect(queryText(fixture, ".card-deck-problem")).toBe(
        "Couldn't load Classic.",
      );
    });

    it("are hidden while mobile cards are drawn", () => {
      harness.presentation.cardStyle.set("mobile");
      openDrawer();

      expect(query(fixture, ".card-deck-selector")).toBeNull();
    });

    it("come back once desktop cards are chosen", () => {
      harness.presentation.cardStyle.set("mobile");
      openDrawer();

      harness.presentation.cardStyle.set("desktop");
      fixture.detectChanges();

      expect(deckButtons().length).toBe(DESKTOP_CARD_DECKS.length);
    });

    it("leave the problem in view while they are hidden", () => {
      // The mobile deck can fail to load too.
      harness.presentation.cardStyle.set("mobile");
      harness.presentation.cardDeckProblem.set("Couldn't load Mobile.");
      openDrawer();

      expect(queryText(fixture, ".card-deck-problem")).toBe(
        "Couldn't load Mobile.",
      );
    });
  });

  describe("the palette", () => {
    /** Returns the palette picker's radio for a palette. */
    function paletteRadio(id: string): HTMLInputElement {
      return queryRequired(
        fixture,
        `fz-theme-picker input[value="${id}"]`,
        HTMLInputElement,
      );
    }

    it("offers every palette in a group named Theme", () => {
      openDrawer();

      expect(
        queryRequired(
          fixture,
          "fz-theme-picker [role='radiogroup']",
        ).getAttribute("aria-label"),
      ).toBe("Theme");
    });

    it("applies the palette picked", () => {
      openDrawer();

      paletteRadio("casino").click();

      expect(TestBed.inject(ThemeService).current()).toBe("casino");
    });
  });

  describe("the felt", () => {
    it("takes the palette's when From the theme is picked", () => {
      harness.presentation.felt.set("purple");
      openDrawer();

      clickElement(fixture, ".felt-theme");

      expect(harness.presentation.felt()).toBe("theme");
    });

    it("checks From the theme while the table takes the palette's", () => {
      openDrawer();

      expect(
        queryRequired(fixture, ".felt-theme").getAttribute("aria-checked"),
      ).toBe("true");
    });

    it("changes when a swatch is picked", () => {
      openDrawer();

      clickElement(fixture, ".felt-option[aria-label='Royal Velvet']");

      expect(harness.presentation.felt()).toBe("purple");
    });

    it("names each swatch, which is otherwise just a colour", () => {
      openDrawer();

      expect(
        queryAll(fixture, ".felt-option").map((button) =>
          button.getAttribute("aria-label"),
        ),
      ).toEqual([
        "Emerald Felt",
        "Deep Ocean",
        "Midnight Charcoal",
        "Royal Velvet",
      ]);
    });

    it("says which palette the felt comes from", () => {
      TestBed.inject(ThemeService).select("casino");
      openDrawer();

      expect(queryText(fixture, ".felt-caption")).toBe(
        "Felt: from the theme (Casino night)",
      );
    });

    it("shows the palette's own felt in From the theme's dot", () => {
      TestBed.inject(ThemeService).select("classic");
      openDrawer();

      expect(
        queryRequired(fixture, ".felt-dot").getAttribute("data-theme"),
      ).toBe("classic");
    });

    it("names a felt chosen apart from the palette", () => {
      harness.presentation.felt.set("blue");
      openDrawer();

      expect(queryText(fixture, ".felt-caption")).toBe("Felt: Deep Ocean");
    });
  });

  describe("reporting a bug", () => {
    /** Returns the drawer's Report a bug button. */
    function reportButton(): HTMLElement {
      return within(queryRequired(fixture, ".drawer-content")).getByRole(
        "button",
        { name: "Report a bug" },
      );
    }

    it("offers Report a bug", () => {
      openDrawer();

      expect(reportButton()).toBeTruthy();
    });

    it("closes itself out of the way of the report's picture", () => {
      openDrawer();
      const closed = onClose();

      reportButton().click();

      expect(closed).toHaveBeenCalledOnce();
    });

    it("reports the game on the table", async () => {
      openDrawer();
      const reports = TestBed.inject(BugReportService);

      reportButton().click();

      await vi.waitFor(() => {
        expect(reports.report()?.title).toBe("[Solitaire Collection] ");
      }, REPORT_WAIT);
      expect(
        new URL(reports.report()?.url ?? "").searchParams.get("game"),
      ).toBe("Klondike · Draw Mode: Draw 3");
    });
  });

  describe("clearing the history", () => {
    /** Presses Clear history. */
    function pressClear(): void {
      within(queryRequired(fixture, ".drawer-content"))
        .getByRole("button", { name: "Clear history" })
        .click();
    }

    it("asks first, saying the recent games are lost for good", () => {
      openDrawer();

      pressClear();

      expect(TestBed.inject(ConfirmService).prompt().message).toBe(
        "You'll lose your list of recent games. You can't undo this.",
      );
    });

    it("forgets the recent games once the player says so", async () => {
      const recent = TestBed.inject(RecentGamesService);
      harness.catalog.catalog.select("freecell");
      TestBed.tick();
      openDrawer();
      pressClear();

      TestBed.inject(ConfirmService).accept();
      await flushMicrotasks();

      expect(recent.games()).toEqual([]);
    });
  });

  it("ends with the version of the game that is running", () => {
    openDrawer();
    const content = queryRequired(fixture, ".drawer-content", HTMLElement);

    expect(content.lastElementChild?.textContent.trim()).toMatch(
      /^Version 549c93a, built June 15, 2031$/,
    );
  });

  it("names the game on the table on its How to play button", () => {
    harness.catalog.select("yukon");
    openDrawer();

    expect(
      queryRequired(
        fixture,
        ".drawer-content .fz-button-secondary",
      ).textContent.trim(),
    ).toBe("How to play Yukon");
  });

  it("opens the rules and closes itself out of the way", async () => {
    openDrawer();
    const closed = onClose();

    clickElement(fixture, ".drawer-content .fz-button-secondary");
    await fixture.whenStable();

    expect(TestBed.inject(GameDocumentationService).isOpen()).toBe(true);
    expect(closed).toHaveBeenCalledOnce();
  });
});

describe("SettingsDrawerComponent's debug panel", () => {
  let fixture: ComponentFixture<SettingsDrawerComponent>;

  /** Opens the drawer, where the game offers its debug menu or not. */
  async function openDrawer(debugMenu: boolean): Promise<void> {
    await configureUiTestBed(SettingsDrawerComponent);
    TestBed.overrideProvider(DEBUG_MENU, { useValue: debugMenu });
    fixture = TestBed.createComponent(SettingsDrawerComponent);
    fixture.componentRef.setInput("open", true);
    fixture.detectChanges();
  }

  it("is offered where the game offers its debug menu, to load a report", async () => {
    await openDrawer(true);

    expect(
      within(queryRequired(fixture, "app-debug-panel")).getByRole("textbox", {
        name: "Load game state",
      }),
    ).toBeTruthy();
  });

  it("is left out where the game offers no debug menu", async () => {
    await openDrawer(false);

    expect(query(fixture, "app-debug-panel")).toBeNull();
  });

  it("closes the drawer once a reported game is loaded", async () => {
    await openDrawer(true);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    const panel = fixture.debugElement.query(By.directive(DebugPanelComponent))
      .componentInstance as DebugPanelComponent;

    panel.loaded.emit();

    expect(closed).toHaveBeenCalledOnce();
  });
});
