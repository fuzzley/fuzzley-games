import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AnnouncerService } from "@fz/ui/announcer";
import {
  type RenderResult,
  render,
  screen,
  within,
} from "@testing-library/angular";
import { provideTestCatalog } from "../../testing/catalog";
import { HomeComponent } from "./home.component";

describe("HomeComponent", () => {
  function renderHome(q?: string): Promise<RenderResult<HomeComponent>> {
    return render(HomeComponent, {
      inputs: q === undefined ? {} : { q },
      providers: [provideRouter([]), provideTestCatalog()],
    });
  }

  function sectionNames(): string[] {
    return screen
      .queryAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent.trim());
  }

  /** Returns each row's section, named by its heading. */
  function shelves(): HTMLElement[] {
    return screen.getAllByRole("region");
  }

  /** Returns the labels of the Play links inside an element. */
  function gamesIn(part: HTMLElement): string[] {
    return within(part)
      .getAllByRole("link", { name: /^Play / })
      .map((link) => link.getAttribute("aria-label") ?? "");
  }

  it("shows every row that holds a game", async () => {
    await renderHome();

    expect(sectionNames()).toEqual([
      "Fuzzley Originals",
      "Solitaire",
      "Puzzles",
    ]);
  });

  it("sets each row on a shelf in its hue", async () => {
    await renderHome();

    expect(shelves().map((shelf) => shelf.dataset["hue"])).toEqual([
      "violet",
      "green",
      "blue",
    ]);
  });

  it("features the Originals' shelf alone", async () => {
    await renderHome();

    expect(
      shelves().map((shelf) => shelf.classList.contains("featured")),
    ).toEqual([true, false, false]);
  });

  it("gives each shelf its row's fuzzball", async () => {
    await renderHome();

    expect(
      shelves().map(
        (shelf) =>
          shelf.querySelector<HTMLElement>("app-row-mascot")?.dataset["hue"],
      ),
    ).toEqual(["violet", "green", "blue"]);
  });

  it("links each row to its full list", async () => {
    await renderHome();

    expect(
      screen
        .getAllByRole("link", { name: /^See all/ })
        .map((link) => link.getAttribute("href")),
    ).toEqual([
      "/category/originals",
      "/category/solitaire",
      "/category/puzzles",
    ]);
  });

  it("shows a game in every row it's in, after the games new to the page", async () => {
    await renderHome();

    expect({
      originals: gamesIn(
        screen.getByRole("region", { name: "Fuzzley Originals" }),
      ),
      puzzles: gamesIn(screen.getByRole("region", { name: "Puzzles" })),
    }).toEqual({
      originals: ["Play Fuzz Flux"],
      puzzles: ["Play Minesweeper", "Play Fuzz Flux"],
    });
  });

  it("describes each row", async () => {
    await renderHome();

    expect(
      [
        "Fuzzball games you’ll only find here.",
        "Card games for one player.",
        "Puzzles and board games.",
      ].map((line) => screen.queryAllByText(line).length),
    ).toEqual([1, 1, 1]);
  });

  it("counts each row's games", async () => {
    await renderHome();

    expect(
      ["1 game", "2 games", "3 games"].map(
        (count) => screen.queryAllByText(count).length,
      ),
    ).toEqual([1, 1, 1]);
  });

  it("shows a search's matches in one grid, with no rows", async () => {
    await renderHome("whitehead");

    expect({
      rows: sectionNames(),
      games: gamesIn(screen.getByRole("main")),
    }).toEqual({ rows: [], games: ["Play Klondike"] });
  });

  it("shows a game a search finds once, however many rows it's in", async () => {
    await renderHome("fuzz");

    expect(gamesIn(screen.getByRole("main"))).toEqual(["Play Fuzz Flux"]);
  });

  it("names the search it shows results for", async () => {
    await renderHome("whitehead");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Results for “whitehead”",
      }),
    ).toBeInTheDocument();
  });

  it("counts the matches out of every game", async () => {
    await renderHome("whitehead");

    expect(screen.getByText("1 of 5 games")).toBeInTheDocument();
  });

  it("says when nothing matches", async () => {
    await renderHome("chess");

    expect(sectionNames()).toEqual([]);
    expect(screen.getByText("No games match.")).toBeInTheDocument();
  });

  it("offers a way back when nothing matches", async () => {
    await renderHome("chess");

    expect(
      screen.getByRole("link", { name: "Show all games" }),
    ).toHaveAttribute("href", "/");
  });

  describe("what it announces", () => {
    function announced(): string {
      return TestBed.inject(AnnouncerService).message();
    }

    it("announces what a search found", async () => {
      await renderHome("whitehead");

      expect(announced()).toBe("1 of 5 games");
    });

    it("announces each new search", async () => {
      const { fixture } = await renderHome();

      fixture.componentRef.setInput("q", "chess");
      await fixture.whenStable();

      expect(announced()).toBe("No games match.");
    });

    it("falls silent once the search is cleared", async () => {
      const { fixture } = await renderHome("whitehead");

      fixture.componentRef.setInput("q", "");
      await fixture.whenStable();

      expect(announced()).toBe("");
    });

    it("leaves nothing for the next page to say", async () => {
      const { fixture } = await renderHome("whitehead");

      fixture.destroy();

      expect(announced()).toBe("");
    });
  });
});
