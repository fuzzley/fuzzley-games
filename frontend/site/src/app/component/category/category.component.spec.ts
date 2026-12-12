import { provideRouter } from "@angular/router";
import { render, screen, within } from "@testing-library/angular";
import type { Game } from "../../model/game";
import type { CatalogData } from "../../service/game_catalog.service";
import {
  TEST_CATALOG,
  provideTestCatalog,
  testGame,
} from "../../testing/catalog";
import { CategoryComponent } from "./category.component";

describe("CategoryComponent", () => {
  async function renderCategory(
    id: string,
    data: CatalogData = TEST_CATALOG,
  ): Promise<void> {
    await render(CategoryComponent, {
      inputs: { id },
      providers: [provideRouter([]), provideTestCatalog(data)],
    });
  }

  /** Returns copies of a test game, each with a slug and name of its own. */
  function copies(slug: string, count: number): Game[] {
    const game = testGame(slug);
    return Array.from({ length: count }, (_, index) => ({
      ...game,
      slug: `${slug}-${index}`,
      name: `${game.name} ${index}`,
    }));
  }

  it("names the row and says what it holds", async () => {
    await renderCategory("puzzles");

    expect(
      screen.getByRole("heading", { level: 1, name: "Puzzles" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Puzzles and board games.")).toBeInTheDocument();
  });

  it("lists every game in the row, in the home page's order", async () => {
    await renderCategory("puzzles");

    expect(
      screen
        .getAllByRole("link", { name: /^(Minesweeper|Fuzz Flux)/ })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/games/minesweeper", "/games/fuzz-flux"]);
    expect(screen.getByText("Reversi")).toBeInTheDocument();
  });

  it("counts its games", async () => {
    await renderCategory("solitaire");

    expect(screen.getByText("2 games")).toBeInTheDocument();
  });

  it("links back to every game", async () => {
    await renderCategory("solitaire");

    expect(screen.getByRole("link", { name: "All games" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("lists every game carrying a tag no row shows, under the tag's name", async () => {
    await renderCategory("cards");

    expect(
      screen.getByRole("heading", { level: 1, name: "Cards" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: /^(Klondike|Baker’s Game)/ })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/games/klondike", "/games/bakers-game"]);
  });

  /** Returns the hues of the page and of its fuzzball, each undefined for none. */
  function hues(): { page: string | undefined; fuzzball: string | undefined } {
    const page = screen.getByRole("main");
    const fuzzball = page.querySelector<HTMLElement>("app-row-mascot");
    return { page: page.dataset["hue"], fuzzball: fuzzball?.dataset["hue"] };
  }

  it("sets a row's page in its hue, its fuzzball too", async () => {
    await renderCategory("solitaire");

    expect(hues()).toEqual({ page: "green", fuzzball: "green" });
  });

  it("sets a tag's page in no hue, its fuzzball plain", async () => {
    await renderCategory("cards");

    expect(hues()).toEqual({ page: undefined, fuzzball: undefined });
  });

  /** Returns each group's heading and the Play links of the games under it. */
  function groups(): [string, string[]][] {
    return screen.queryAllByRole("region").map((group) => [
      within(group).getByRole("heading", { level: 2 }).textContent.trim(),
      within(group)
        .getAllByRole("link", { name: /^Play / })
        .map((link) => link.getAttribute("aria-label") ?? ""),
    ]);
  }

  it("lists a row's games under a heading for each group", async () => {
    await renderCategory("solitaire");

    expect(groups()).toEqual([
      ["Klondike", ["Play Klondike"]],
      ["FreeCell", ["Play Baker’s Game"]],
    ]);
  });

  it("counts each group's games", async () => {
    await renderCategory("solitaire");

    expect(
      within(screen.getByRole("region", { name: "FreeCell" })).getByText(
        "1 game",
      ),
    ).toBeInTheDocument();
  });

  it("links to each group's heading from the top of the page", async () => {
    await renderCategory("solitaire");

    expect(
      within(screen.getByRole("navigation", { name: "On this page" }))
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/category/solitaire#klondike", "/category/solitaire#freecell"]);
  });

  it("names each heading as its link does, and lets a jump focus it", async () => {
    await renderCategory("solitaire");

    const heading = screen.getByRole("heading", { level: 2, name: "FreeCell" });

    expect(heading).toHaveAttribute("id", "freecell");
    expect(heading).toHaveAttribute("tabindex", "-1");
  });

  it("loads the pictures of the page's first 6 games at once, across its groups", async () => {
    await renderCategory("solitaire", {
      ...TEST_CATALOG,
      games: [...copies("klondike", 5), ...copies("bakers-game", 3)],
    });

    expect(
      Array.from(document.querySelectorAll("app-game-thumb img"), (img) =>
        img.getAttribute("loading"),
      ),
    ).toEqual([
      ...Array<string>(6).fill("eager"),
      ...Array<string>(2).fill("lazy"),
    ]);
  });

  it("lists a row that groups nothing as one grid", async () => {
    await renderCategory("puzzles");

    expect({
      groups: groups(),
      links: screen.queryByRole("navigation", { name: "On this page" }),
    }).toEqual({ groups: [], links: null });
  });

  it("gives no page to a tag a row shows", async () => {
    await renderCategory("puzzle");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "There’s no category at this address.",
      }),
    ).toBeInTheDocument();
  });

  it("says when there's no category at the address", async () => {
    await renderCategory("hearts");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "There’s no category at this address.",
      }),
    ).toBeInTheDocument();
  });
});
