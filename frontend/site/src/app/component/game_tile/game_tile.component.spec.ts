import { provideRouter } from "@angular/router";
import { render, screen } from "@testing-library/angular";
import type { Game } from "../../model/game";
import {
  TEST_CATALOG,
  provideTestCatalog,
  testGame,
} from "../../testing/catalog";
import { GameTileComponent, tilesOf } from "./game_tile.component";

describe("GameTileComponent", () => {
  async function renderTile(slug: string): Promise<void> {
    await renderGame(testGame(slug));
  }

  async function renderGame(game: Game): Promise<void> {
    await render(GameTileComponent, {
      inputs: { game },
      providers: [
        provideRouter([]),
        provideTestCatalog({ ...TEST_CATALOG, games: [game] }),
      ],
    });
  }

  function inDevelopment(slug: string): Game {
    return { ...testGame(slug), inDevelopment: true };
  }

  it("links a hosted game to its page", async () => {
    await renderTile("klondike");

    expect(screen.getByRole("link", { name: /^Klondike/ })).toHaveAttribute(
      "href",
      "/games/klondike",
    );
  });

  it("links a hosted game straight to its build", async () => {
    await renderTile("klondike");

    expect(screen.getByRole("link", { name: "Play Klondike" })).toHaveAttribute(
      "href",
      "/play/solitaire/#/klondike",
    );
  });

  it("says who plays a game and for how long", async () => {
    await renderTile("reversi");

    expect(screen.getByText("2 players")).toBeInTheDocument();
    expect(screen.getByText("10 min")).toBeInTheDocument();
  });

  it("shows a game still to come with no link, and says so", async () => {
    await renderTile("reversi");

    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });

  it("says a game that plays is still in development", async () => {
    await renderGame(inDevelopment("minesweeper"));

    expect(screen.getByText("In development")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Play Minesweeper" }),
    ).toBeInTheDocument();
  });

  it("gives a finished hosted game no badge", async () => {
    await renderTile("klondike");

    expect(screen.queryByText(/Coming soon|In development/)).toBeNull();
  });
});

describe("tilesOf", () => {
  /** Returns whether each of 8 tiles loads its picture at once. */
  function eagerOf8(above?: number): boolean[] {
    const games = Array.from({ length: 8 }, () => testGame("klondike"));
    return tilesOf(games, above).map((tile) => tile.eager);
  }

  it("loads the pictures of a page's first 6 tiles at once", () => {
    expect(eagerOf8()).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });

  it("counts the tiles of the lists above", () => {
    expect(eagerOf8(4)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});
