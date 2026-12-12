import { provideRouter } from "@angular/router";
import { render, screen } from "@testing-library/angular";
import { provideTestCatalog } from "../../testing/catalog";
import { CategoryComponent } from "./category.component";

describe("CategoryComponent", () => {
  async function renderCategory(id: string): Promise<void> {
    await render(CategoryComponent, {
      inputs: { id },
      providers: [provideRouter([]), provideTestCatalog()],
    });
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
