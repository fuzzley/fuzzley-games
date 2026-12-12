import type { Provider } from "@angular/core";
import type { Game, PlayerCount } from "../model/game";
import { ROWS } from "../provider/rows";
import { TAGS } from "../provider/tags";
import {
  CATALOG_DATA,
  type CatalogData,
} from "../service/game_catalog.service";

const SOLO: PlayerCount = { min: 1, max: 1 };

/**
 * A small catalog for specs, so they read the games they assert on rather
 * than the ones the site happens to list.
 */
export const TEST_CATALOG: CatalogData = {
  rows: ROWS,
  tags: TAGS,
  games: [
    {
      slug: "fuzz-flux",
      name: "Fuzz Flux",
      tags: ["originals", "puzzle", "match-3"],
      blurb: "Line up 3 fuzzballs of a kind.",
      players: SOLO,
      minutes: 3,
      play: { build: "fuzz-flux" },
    },
    {
      slug: "klondike",
      name: "Klondike",
      tags: ["solitaire", "cards", "klondike"],
      blurb: "Turn the stock, build down in alternating colors.",
      aliases: ["Whitehead"],
      players: SOLO,
      minutes: 5,
      play: { build: "solitaire", id: "klondike" },
    },
    {
      slug: "bakers-game",
      name: "Baker’s Game",
      tags: ["solitaire", "cards", "freecell"],
      blurb: "Columns build down in a single suit.",
      players: SOLO,
      minutes: 8,
      play: { build: "solitaire", id: "bakers" },
    },
    {
      slug: "minesweeper",
      name: "Minesweeper",
      tags: ["puzzle", "logic"],
      blurb: "Clear the field using the numbers.",
      players: SOLO,
      minutes: 5,
      play: { build: "minesweeper" },
    },
    {
      slug: "reversi",
      name: "Reversi",
      tags: ["board"],
      blurb: "Flank your opponent’s discs to flip them.",
      players: { min: 2, max: 2 },
      minutes: 10,
    },
  ],
};

/** Provides a catalog of the given data in place of the site's own. */
export function provideTestCatalog(data = TEST_CATALOG): Provider {
  return { provide: CATALOG_DATA, useValue: data };
}

/** Returns one of TEST_CATALOG's games. */
export function testGame(slug: string): Game {
  const game = TEST_CATALOG.games.find((candidate) => candidate.slug === slug);
  if (!game) throw new Error(`TEST_CATALOG has no game "${slug}".`);
  return game;
}
