// The keys of C19 through the whole page: Tab between the stage's buttons,
// the shelf's rows and the bar, a stop for each row with the arrows inside
// it, the stage's keys from wherever the focus is in the room, and Esc
// closing every card the page opens.

import {
  type EnvironmentProviders,
  type Provider,
  inject,
  provideEnvironmentInitializer,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { watchResizes } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { LIANA_SAYS } from "../rules/visits/liana_says";
import { provideChunksAtHand } from "../testing/chunks_at_hand";
import { lookOf } from "../testing/looks";
import { renderPageOnceFirst } from "../testing/page_once_first";
import { layShelvesOut } from "../testing/shelves_laid";
import { MIDNIGHT_ROLES } from "../testing/stage_roles";
import { WELCOME_CLOSED } from "../testing/welcomed";
import { STAGE_ROLES } from "../view/colors/palette";
import { AppComponent } from "./app.component";
import { provideHouseOfLoomBugReports } from "./bug_report/house_of_loom_bug_reports";
import { provideHouseOfLoomHistory } from "./play/history";
import { GameService } from "./play/game.service";
import { SavedGameService } from "./play/saved_game.service";
import { SettingsService } from "./play/settings.service";
import { ViewKitService } from "./play/view_kit.service";

/**
 * Returns what the page is rendered with: the bug reports and the history
 * main.ts provides, every chunk it loads on demand at hand, and Liana's
 * welcome answered.
 */
function pageProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideHouseOfLoomBugReports(),
    provideHouseOfLoomHistory(),
    ...provideChunksAtHand(),
    // Liana's welcome waits as every page loads: answered as the game is
    // taken up, before the page renders, it never loads.
    provideEnvironmentInitializer(() => {
      inject(SavedGameService);
      inject(GameService).play(WELCOME_CLOSED);
    }),
  ];
}

/**
 * Renders the game, with {@link pageProviders}, on a page painted in a dark
 * palette, its shelves laid out as the design's phone lays them, with Less
 * motion on, so each sheet rises at once, the fuzzball in a beanie on the
 * hats' shelf, whose swatches dye it, and the fuzzball holding the focus,
 * as the page hands it as it loads; and returns a function that lets the
 * page settle.
 */
async function renderApp(): Promise<() => Promise<void>> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(AppComponent, {
    providers: pageProviders(),
  });
  layShelvesOut();
  TestBed.inject(SettingsService).update({ lessMotion: true });
  await TestBed.inject(ViewKitService).arrived;
  const game = TestBed.inject(GameService);
  game.takeUp({ ...game.game(), look: lookOf({ hat: "beanie" }) });
  await fixture.whenStable();
  return () => fixture.whenStable();
}

/** Presses Tab so many times, and returns each stop it reached, by its row of the shelf or its name. */
async function tabStops(count: number): Promise<string[]> {
  const stops: string[] = [];
  for (let stop = 0; stop < count; stop++) {
    await userEvent.tab();
    stops.push(stopOf(document.activeElement));
  }
  return stops;
}

/** Returns the row of the shelf an element stands in, or its name where it stands in none, or "the page's end" for the page's body, where Tab leaves the page. */
function stopOf(element: Element | null): string {
  if (element === document.body) return "the page's end";
  if (element?.closest('[role="tablist"]')) return "the tabs";
  if (element?.closest('[role="radiogroup"]')) return "the swatches";
  if (element?.closest('[role="grid"]')) return "the tiles";
  return (
    element?.getAttribute("aria-label") ??
    element?.getAttribute("title") ??
    element?.textContent.trim() ??
    ""
  );
}

/** A row of the shelf, one stop in the tab order. */
type Row = "the tabs" | "the swatches" | "the tiles";

/** Returns each item of a row of the shelf, in the order it stands. */
function rowItems(row: Row): HTMLElement[] {
  switch (row) {
    case "the tabs":
      return screen.getAllByRole("tab");
    case "the swatches":
      return screen.getAllByRole("radio");
    case "the tiles":
      return within(screen.getByRole("grid")).getAllByRole("button");
  }
}

/** Returns the item of a row the tab order stops on: the open tab, the dye in use, or the first tile. */
function rowStop(row: Row): HTMLElement {
  switch (row) {
    case "the tabs":
      return screen.getByRole("tab", { selected: true });
    case "the swatches":
      return screen.getByRole("radio", { checked: true });
    case "the tiles":
      return within(screen.getByRole("grid")).getByRole("button", {
        name: "Nothing",
      });
  }
}

/** Describes how a player opens a card, the page left to settle as it does. */
type Opening = (settle: () => Promise<void>) => Promise<void>;

/** Returns the opening of a card at a button of the page, by their names, which waits for the card to show. */
function opening(button: string, card: string): Opening {
  return async (settle) => {
    await userEvent.click(screen.getByRole("button", { name: button }));
    await settle();
    await screen.findByRole("dialog", { name: card });
  };
}

/** Opens the house card at House, then the front door's card at its tile. */
async function atFrontDoor(): Promise<void> {
  await userEvent.click(screen.getByRole("button", { name: "House" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Front door" }),
  );
  await screen.findByRole("dialog", { name: "At the front door" });
}

/** Begins the first request from the front door, its sheet open. */
async function requestArriving(): Promise<void> {
  await atFrontDoor();
  await userEvent.click(screen.getByRole("button", { name: /^Request 1\b/ }));
  await screen.findByRole("button", { name: "Start" });
}

/** Begins the first request, puts its sheet away and presses D, its result open. */
async function requestDone(): Promise<void> {
  await requestArriving();
  await userEvent.click(screen.getByRole("button", { name: "Start" }));
  await userEvent.keyboard("d");
  await screen.findByRole("button", { name: "Keep dressing" });
}

/** Begins a new game, as Clear history does, Liana's welcome open over it. */
async function welcomedAnew(settle: () => Promise<void>): Promise<void> {
  TestBed.inject(GameService).newGame();
  await settle();
  await screen.findByRole("dialog", { name: LIANA_SAYS.hello });
}

/** Opens the settings at Settings, and clears the history at Clear history and its question's, the settings left open. */
async function clearHistory(): Promise<void> {
  await userEvent.click(screen.getByRole("button", { name: "Settings" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Clear history" }),
  );
  await userEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Clear history",
    }),
  );
}

/** Each card the page opens, and how the player opens it. */
const CARDS: readonly (readonly [card: string, open: Opening])[] = [
  ["Liana's welcome", welcomedAnew],
  ["How to play", opening("How to play", "How to play")],
  ["Settings", opening("Settings", "Settings")],
  ["the house card", opening("House", "The house")],
  ["the front door's card", atFrontDoor],
  ["Looks", opening("Looks", "Looks")],
  ["Your picture", opening("Picture", "Your picture")],
  ["a request's sheet", requestArriving],
  ["its result", requestDone],
];

// Each case renders the whole page and plays it with the keys, some
// through several cards: the seventeen presses of Tab alone take about a
// second, and have run past the 5 s a case is given on a machine busy
// with other suites.
describe("the page's keys (C19)", { timeout: 15_000 }, () => {
  watchResizes();
  renderPageOnceFirst(pageProviders());

  it("take Tab from the fuzzball through the corners, House last, the shelf's rows, the page's arrows, the bar and the top panel back to the fuzzball, a stop for each row", async () => {
    await renderApp();

    const stops = await tabStops(17);

    expect(stops).toEqual([
      "Undo",
      "Surprise me",
      "Restart",
      "House",
      "the tabs",
      "the swatches",
      "the tiles",
      "Previous page",
      "Next page",
      "Fuzzley Games",
      "Sound",
      "How to play",
      "Settings",
      "the page's end",
      "Looks",
      "Picture",
      "Fuzzball",
    ]);
  });

  it.each(["the tabs", "the swatches", "the tiles"] as const)(
    "move along %s to the next with the arrow keys",
    async (row) => {
      await renderApp();
      const stop = rowStop(row);
      const items = rowItems(row);
      stop.focus();

      await userEvent.keyboard("{ArrowRight}");

      expect(items.indexOf(document.activeElement as HTMLElement)).toBe(
        items.indexOf(stop) + 1,
      );
    },
  );

  it.each(["the tabs", "the swatches", "the tiles"] as const)(
    "play C from %s, the focus staying in the row",
    async (row) => {
      await renderApp();
      rowStop(row).focus();

      await userEvent.keyboard("c");

      expect([
        TestBed.inject(GameService).game().look.charge,
        stopOf(document.activeElement),
      ]).toEqual([2, row]);
    },
  );

  it.each(["the tabs", "the swatches", "the tiles"] as const)(
    "open the house card at H from %s",
    async (row) => {
      const settle = await renderApp();
      rowStop(row).focus();

      await userEvent.keyboard("h");
      await settle();

      expect(
        await screen.findByRole("dialog", { name: "The house" }),
      ).toBeVisible();
    },
  );

  it.each(["{Enter}", " "])("put a thing on at %s on its tile", async (key) => {
    await renderApp();
    within(screen.getByRole("grid"))
      .getByRole("button", { name: "Earmuffs" })
      .focus();

    await userEvent.keyboard(key);

    expect(TestBed.inject(GameService).game().look.hat).toEqual({
      id: "earmuffs",
    });
  });

  it.each(CARDS)(
    "close %s at Esc, the fuzzball taking the focus back",
    async (_, open) => {
      const settle = await renderApp();
      await open(settle);

      await userEvent.keyboard("{Escape}");
      await settle();

      expect([
        screen.queryByRole("dialog"),
        stopOf(document.activeElement),
      ]).toEqual([null, "Fuzzball"]);
    },
  );

  it("leave Liana's welcome to wait at Clear history while the settings are open", async () => {
    const settle = await renderApp();

    await clearHistory();
    await settle();

    expect(
      screen.queryByRole("dialog", { name: LIANA_SAYS.hello }),
    ).not.toBeInTheDocument();
  });

  it("show Liana's welcome as the settings close at Esc after Clear history, Grant wishes taking the focus", async () => {
    const settle = await renderApp();
    await clearHistory();
    await settle();

    await userEvent.keyboard("{Escape}");
    await settle();

    expect(
      await screen.findByRole("button", { name: "Grant wishes" }),
    ).toHaveFocus();
  });

  it("close Clear history's question at Esc, back to the settings", async () => {
    const settle = await renderApp();
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Clear history" }),
    );
    await screen.findByRole("alertdialog");

    await userEvent.keyboard("{Escape}");
    await settle();

    expect([
      screen.queryByRole("alertdialog"),
      screen
        .getByRole("dialog", { name: "Settings" })
        .contains(document.activeElement),
    ]).toEqual([null, true]);
  });
});
