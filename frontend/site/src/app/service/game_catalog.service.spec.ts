import { TestBed } from "@angular/core/testing";
import { TEST_CATALOG, provideTestCatalog, testGame } from "../testing/catalog";
import { type CatalogData, GameCatalog } from "./game_catalog.service";

describe("GameCatalog", () => {
  let catalog: GameCatalog;

  beforeEach(() => {
    catalog = catalogOf(TEST_CATALOG);
  });

  /** Returns a catalog of the given data. */
  function catalogOf(data: CatalogData): GameCatalog {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideTestCatalog(data)] });
    return TestBed.inject(GameCatalog);
  }

  /** Returns the slugs of the games a search finds, in its order. */
  function found(query: string): string[] {
    return catalog.search(query).map((game) => game.slug);
  }

  it("finds a game by its slug", () => {
    expect(catalog.findGame("bakers-game")?.name).toBe("Baker’s Game");
  });

  it("finds no game for an unknown slug", () => {
    expect(catalog.findGame("hearts")).toBeUndefined();
  });

  it("finds a row by its id", () => {
    expect(catalog.findRow("puzzles")?.name).toBe("Puzzles");
  });

  it("finds no row for an unknown id", () => {
    expect(catalog.findRow("classics")).toBeUndefined();
  });

  /** Returns what a category page lists, as plain data. */
  function categoryAt(id: string): object | undefined {
    const page = catalog.findCategory(id);
    return (
      page && {
        name: page.name,
        description: page.description,
        row: page.row?.id ?? null,
        games: page.games.map((game) => game.slug),
        groups: page.groups.map((group) => ({
          tag: group.tag.id,
          games: group.games.map((game) => game.slug),
        })),
      }
    );
  }

  it("finds a row's page, listing its games in the home page's order", () => {
    expect(categoryAt("puzzles")).toEqual({
      name: "Puzzles",
      description: "Puzzles and board games.",
      row: "puzzles",
      games: ["minesweeper", "reversi", "fuzz-flux"],
      groups: [],
    });
  });

  it("groups a row's page under the tags it groups by, leaving out a tag no game carries", () => {
    expect(categoryAt("solitaire")).toMatchObject({
      groups: [
        { tag: "klondike", games: ["klondike"] },
        { tag: "freecell", games: ["bakers-game"] },
      ],
    });
  });

  it("finds the page of a tag no row shows or groups, with no line", () => {
    expect(categoryAt("logic")).toEqual({
      name: "Logic",
      description: null,
      row: null,
      games: ["minesweeper"],
      groups: [],
    });
  });

  it.each(["puzzle", "klondike", "hearts"])(
    "finds no page for %s, which a row shows or groups, or no tag is",
    (id) => {
      expect(catalog.findCategory(id)).toBeUndefined();
    },
  );

  it("lists the games carrying a tag, in the catalog's order", () => {
    expect(catalog.gamesTagged("puzzle").map((game) => game.slug)).toEqual([
      "fuzz-flux",
      "minesweeper",
    ]);
  });

  /** Returns a game's chips as plain data. */
  function chipsOf(slug: string): object[] {
    return catalog.chipsOf(testGame(slug)).map((chip) => ({
      name: chip.tag.name,
      row: chip.row?.id ?? null,
      link: [...chip.link],
      fragment: chip.fragment,
    }));
  }

  it("gives a game's tags those a row shows first, each leading to the row", () => {
    expect(chipsOf("fuzz-flux")).toEqual([
      {
        name: "Originals",
        row: "originals",
        link: ["/category", "originals"],
        fragment: undefined,
      },
      {
        name: "Puzzle",
        row: "puzzles",
        link: ["/category", "puzzles"],
        fragment: undefined,
      },
      {
        name: "Match-3",
        row: null,
        link: ["/category", "match-3"],
        fragment: undefined,
      },
    ]);
  });

  it("leads from a tag a row groups to its heading on the row's page", () => {
    expect(chipsOf("bakers-game")).toContainEqual({
      name: "FreeCell",
      row: null,
      link: ["/category", "solitaire"],
      fragment: "freecell",
    });
  });

  it("gives every row a game carries, in the home page's order", () => {
    expect(catalog.rowsOf(testGame("fuzz-flux")).map((row) => row.id)).toEqual([
      "originals",
      "puzzles",
    ]);
  });

  it("lists a row's games by any of the tags it shows", () => {
    expect(catalog.gamesIn("solitaire").map((game) => game.slug)).toEqual([
      "klondike",
      "bakers-game",
    ]);
  });

  it("lists a row's games no earlier row holds first", () => {
    expect(catalog.gamesIn("puzzles").map((game) => game.slug)).toEqual([
      "minesweeper",
      "reversi",
      "fuzz-flux",
    ]);
  });

  it("lists no games for a row none carry", () => {
    expect(catalog.gamesIn("arcade")).toEqual([]);
  });

  it("finds a game by its name, ignoring case", () => {
    expect(found("KLON")).toEqual(["klondike"]);
  });

  it("finds a game by its blurb", () => {
    expect(found("stock")).toEqual(["klondike"]);
  });

  it("finds a game by its other names", () => {
    expect(found("whitehead")).toEqual(["klondike"]);
  });

  it("finds a game by its tags", () => {
    expect(found("logic")).toEqual(["minesweeper"]);
  });

  it("finds a game by the rows it's in", () => {
    expect(found("fuzzley originals")).toEqual(["fuzz-flux"]);
  });

  it("finds a solitaire game by its family", () => {
    expect(found("freecell")).toEqual(["bakers-game"]);
  });

  it("lists the games whose name matches first", () => {
    catalog = catalogOf({
      ...TEST_CATALOG,
      games: [
        { ...testGame("minesweeper"), blurb: "Not a bit like Fuzz Flux." },
        testGame("fuzz-flux"),
      ],
    });

    expect(found("fuzz flux")).toEqual(["fuzz-flux", "minesweeper"]);
  });

  it("lists the other matches in the catalog's order", () => {
    expect(found("puzzle")).toEqual(["fuzz-flux", "minesweeper", "reversi"]);
  });

  it("finds a game once, however many of its rows match", () => {
    expect(found("fuzz")).toEqual(["fuzz-flux"]);
  });

  it("ignores apostrophes in the query and the game", () => {
    expect(found("bakers")).toEqual(["bakers-game"]);
    expect(found("baker's game")).toEqual(["bakers-game"]);
  });

  it("needs every word of the query to match", () => {
    expect(found("solitaire hearts")).toEqual([]);
  });
});
