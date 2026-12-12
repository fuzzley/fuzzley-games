import { describe, it, expect, beforeEach } from "vitest";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { GameHelpModalComponent } from "./game_help_modal.component";
import { GameDocumentationService } from "./game_documentation.service";
import {
  configureUiTestBed,
  type UiHarness,
} from "../../../testing/ui/testbed";
import {
  queryRequired,
  queryText,
  clickElement,
  query,
  rootElement,
} from "../../../testing/dom";
import { within } from "@testing-library/dom";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  clickBackdrop,
  isDialogOpen,
  pressEscape,
} from "../../../testing/dialog";

describe("GameHelpModalComponent", () => {
  let fixture: ComponentFixture<GameHelpModalComponent>;
  let docService: GameDocumentationService;
  let harness: UiHarness;
  let user: UserEvent;

  beforeEach(async () => {
    harness = await configureUiTestBed(GameHelpModalComponent);

    fixture = TestBed.createComponent(GameHelpModalComponent);
    docService = TestBed.inject(GameDocumentationService);
    fixture.detectChanges();
    user = userEvent.setup();
  });

  /** Opens the modal and renders it. */
  async function openHelp(): Promise<void> {
    await docService.openHelp();
    fixture.detectChanges();
  }

  /** Returns the tab of a name, as the tab list shows it. */
  function tab(name: string): HTMLElement {
    return within(rootElement(fixture)).getByRole("tab", { name });
  }

  /** Clicks the tab of a name, and renders the result. */
  async function chooseTab(name: string): Promise<void> {
    await user.click(tab(name));
    fixture.detectChanges();
  }

  /** Returns the headings of the rules tab's cards. */
  function ruleHeadings(): string[] {
    return within(
      within(rootElement(fixture)).getByRole("tabpanel", { name: "Rules" }),
    )
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent.trim());
  }

  /** Returns the name of the tab that is selected. */
  function selectedTab(): string | null {
    return (
      within(rootElement(fixture))
        .queryByRole("tab", { selected: true })
        ?.textContent.trim() ?? null
    );
  }

  /** Returns the names of the panels on show, which are not inert. */
  function shownPanels(): string[] {
    return ["Overview", "Rules", "Options"].filter((name) => {
      const panel = within(rootElement(fixture)).queryByRole("tabpanel", {
        name,
      });
      return panel !== null && !panel.hasAttribute("inert");
    });
  }

  describe("showing and hiding", () => {
    it("stays closed until help is asked for", () => {
      expect(isDialogOpen(fixture)).toBe(false);
    });

    it("opens on the documentation for the game on the table", async () => {
      await openHelp();

      expect(isDialogOpen(fixture)).toBe(true);
      expect(queryText(fixture, ".game-title")).toBe("Test Klondike");
    });

    it("names the dialog for the game", async () => {
      await openHelp();

      expect(
        within(rootElement(fixture)).getByRole("dialog", {
          name: "How to play Test Klondike",
        }),
      ).toBeTruthy();
    });

    it("closes when the close button is clicked", async () => {
      await openHelp();

      clickElement(fixture, "button[aria-label='Close How to play']");
      fixture.detectChanges();

      expect(docService.isOpen()).toBe(false);
      expect(isDialogOpen(fixture)).toBe(false);
    });

    it("closes on Escape", async () => {
      await openHelp();

      pressEscape();
      fixture.detectChanges();

      expect(docService.isOpen()).toBe(false);
    });

    it("closes when the backdrop outside the panel is clicked", async () => {
      await openHelp();

      clickBackdrop(fixture);
      fixture.detectChanges();

      expect(docService.isOpen()).toBe(false);
    });

    it("stays open when the panel itself is clicked", async () => {
      await openHelp();

      queryRequired(fixture, ".modal-dialog").click();
      fixture.detectChanges();

      expect(docService.isOpen()).toBe(true);
    });

    it("does nothing when Escape is pressed while already closed", () => {
      pressEscape();
      fixture.detectChanges();

      expect(docService.isOpen()).toBe(false);
    });

    it("says so for a game with no documentation written yet", async () => {
      harness.catalog.catalog.select("scorpion");
      await openHelp();

      expect(queryText(fixture, ".callout-title")).toContain("No rules yet");
    });
  });

  describe("focus", () => {
    it("moves focus into the dialog when it opens", async () => {
      await openHelp();

      expect(
        queryRequired(fixture, "dialog").contains(document.activeElement),
      ).toBe(true);
    });

    it("lands on the close button rather than the outbound Wikipedia link", async () => {
      await openHelp();

      expect(document.activeElement).toBe(
        queryRequired(fixture, "button[aria-label='Close How to play']"),
      );
    });

    it("restores focus to whatever opened it", async () => {
      const trigger = document.createElement("button");
      document.body.appendChild(trigger);
      trigger.focus();

      await openHelp();
      docService.closeHelp();
      fixture.detectChanges();

      expect(document.activeElement).toBe(trigger);
      trigger.remove();
    });
  });

  describe("tabs", () => {
    it("opens on the overview tab, with the goal", async () => {
      await openHelp();

      expect(selectedTab()).toBe("Overview");
      expect(queryText(fixture, ".goal")).toBe(
        "Move every card to the foundations.",
      );
    });

    it("gives the fact line above the goal", async () => {
      await openHelp();

      expect(queryText(fixture, ".facts")).toBe("1 test deck.");
    });

    it("leaves out a fact line that isn't written yet", async () => {
      harness.catalog.catalog.select("freecell");
      await openHelp();

      expect(query(fixture, ".facts")).toBeNull();
    });

    it("shows the detailed rules when the rules tab is clicked", async () => {
      await openHelp();

      await chooseTab("Rules");

      expect(selectedTab()).toBe("Rules");
      expect(queryText(fixture, ".rules-grid")).toContain(
        "Seven tableau columns.",
      );
    });

    it("gives what is good to know where the game has any", async () => {
      await openHelp();

      await chooseTab("Rules");

      expect(ruleHeadings()).toEqual(["Layout", "Moves", "Good to know"]);
    });

    it("leaves out what is good to know where the game has none", async () => {
      harness.catalog.catalog.select("freecell");
      await openHelp();

      await chooseTab("Rules");

      expect(ruleHeadings()).toEqual(["Layout", "Moves"]);
    });

    it("explains each choice on the variants tab", async () => {
      await openHelp();

      await chooseTab("Options");

      // Joined to the catalog: the label comes from the rule the game
      // declares, the explanation from the documentation.
      expect(queryText(fixture, ".choice-badge")).toBe("Draw 1");
      expect(queryText(fixture, ".choice-effect")).toBe(
        "Turns one card at a time.",
      );
    });

    it("opens on the rules of a game other than the one on the table", async () => {
      harness.catalog.catalog.select("freecell");

      await docService.openHelp("klondike");
      fixture.detectChanges();

      expect(queryText(fixture, ".game-title")).toBe("Test Klondike");
    });

    it("labels the choices of a game other than the one on the table", async () => {
      harness.catalog.catalog.select("freecell");
      await docService.openHelp("klondike");
      fixture.detectChanges();

      await chooseTab("Options");

      expect(queryText(fixture, ".choice-badge")).toBe("Draw 1");
    });

    it("offers no variants tab for a game with no options", async () => {
      harness.catalog.catalog.select("freecell");
      await openHelp();

      expect(
        within(rootElement(fixture)).queryByRole("tab", { name: "Options" }),
      ).toBeNull();
    });

    it("moves to the next tab on ArrowRight", async () => {
      await openHelp();
      await chooseTab("Overview");

      await user.keyboard("{ArrowRight}");
      fixture.detectChanges();

      expect(selectedTab()).toBe("Rules");
    });

    it("wraps to the last tab on ArrowLeft from the first", async () => {
      await openHelp();
      await chooseTab("Overview");

      await user.keyboard("{ArrowLeft}");
      fixture.detectChanges();

      expect(selectedTab()).toBe("Options");
    });

    it("moves to the last tab on End", async () => {
      await openHelp();
      await chooseTab("Overview");

      await user.keyboard("{End}");
      fixture.detectChanges();

      expect(selectedTab()).toBe("Options");
    });

    it("moves focus to the tab it selects", async () => {
      await openHelp();
      await chooseTab("Overview");

      await user.keyboard("{ArrowRight}");
      fixture.detectChanges();

      expect(document.activeElement).toBe(tab("Rules"));
    });

    it("shows only the chosen tab's panel", async () => {
      await openHelp();

      await chooseTab("Rules");

      expect(shownPanels()).toEqual(["Rules"]);
    });

    it("keeps the tablist to one tab stop, as a tablist should", async () => {
      await openHelp();

      await chooseTab("Rules");

      expect(tab("Overview").getAttribute("tabindex")).toBe("-1");
      expect(tab("Rules").getAttribute("tabindex")).toBe("0");
    });

    it("returns to the overview tab when reopened", async () => {
      await openHelp();
      await chooseTab("Rules");
      docService.closeHelp();
      fixture.detectChanges();

      await openHelp();

      expect(selectedTab()).toBe("Overview");
    });

    it("falls back to the overview when the new game lacks the tab that was open", async () => {
      await openHelp();
      await chooseTab("Options");
      docService.closeHelp();
      harness.catalog.catalog.select("freecell");

      await openHelp();

      expect(selectedTab()).toBe("Overview");
    });
  });

  describe("the hero screenshot", () => {
    /** Fires an image event on the screenshot and renders the result. */
    function resolveImage(type: "load" | "error"): void {
      queryRequired(fixture, ".screenshot-img").dispatchEvent(new Event(type));
      fixture.detectChanges();
    }

    /** Closes the modal and renders it. */
    function closeHelp(): void {
      docService.closeHelp();
      fixture.detectChanges();
    }

    /** Returns whether the screenshot shows as loaded. */
    function isImageLoaded(): boolean {
      return queryRequired(
        fixture,
        ".img-skeleton-container",
      ).classList.contains("is-loaded");
    }

    it("shows neither loaded nor failed before the image resolves", async () => {
      await openHelp();

      const container = queryRequired(fixture, ".img-skeleton-container");
      expect(container.classList.contains("is-loaded")).toBe(false);
      expect(container.classList.contains("is-failed")).toBe(false);
    });

    it("marks itself loaded once the image arrives", async () => {
      await openHelp();

      resolveImage("load");

      expect(isImageLoaded()).toBe(true);
    });

    // Its panel stays rendered while hidden, so the <img> and what it has
    // loaded outlast a look at another tab.
    it("keeps the screenshot while another tab is shown", async () => {
      await openHelp();

      await chooseTab("Rules");

      expect(
        within(rootElement(fixture)).getByRole("img", {
          name: "A test board.",
          hidden: true,
        }),
      ).toBeTruthy();
    });

    it("says so when the image cannot be loaded", async () => {
      await openHelp();

      resolveImage("error");

      expect(queryText(fixture, ".screenshot-failed-text")).toContain(
        "Couldn't load the picture",
      );
    });

    // The dialog keeps its <img> while closed, and an image that has loaded
    // does not fire `load` again when it is shown.
    it("stays loaded when the dialog is reopened", async () => {
      await openHelp();
      resolveImage("load");
      closeHelp();

      await openHelp();

      expect(isImageLoaded()).toBe(true);
    });

    it("shows a new game's screenshot that loaded while the dialog was closed", async () => {
      await openHelp();
      resolveImage("load");
      closeHelp();
      harness.catalog.catalog.select("freecell");
      fixture.detectChanges();
      resolveImage("load");

      await openHelp();

      expect(isImageLoaded()).toBe(true);
    });

    it("waits for a new game's screenshot instead of showing the last one's", async () => {
      await openHelp();
      resolveImage("load");
      closeHelp();
      harness.catalog.catalog.select("freecell");

      await openHelp();

      expect(isImageLoaded()).toBe(false);
    });

    it("tries a screenshot that failed again when the dialog is reopened", async () => {
      await openHelp();
      resolveImage("error");
      closeHelp();

      await openHelp();

      expect(query(fixture, ".screenshot-img")).not.toBeNull();
    });
  });

  describe("the Wikipedia link", () => {
    it("is offered when the documentation names an article", async () => {
      await openHelp();

      expect(query(fixture, ".wiki-badge")?.getAttribute("href")).toContain(
        "wikipedia.org",
      );
    });

    it("opens safely, without handing the new tab an opener", async () => {
      await openHelp();

      expect(query(fixture, ".wiki-badge")?.getAttribute("rel")).toContain(
        "noopener",
      );
    });

    it("is absent when the documentation names none", async () => {
      harness.catalog.catalog.select("freecell");
      await openHelp();

      expect(query(fixture, ".wiki-badge")).toBeNull();
    });
  });
});
