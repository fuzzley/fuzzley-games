import { Injectable, InjectionToken, inject } from "@angular/core";
import type { Game } from "../model/game";
import { ROWS, type Row, type RowId } from "../provider/rows";
import { GAMES } from "../provider/games";
import { TAGS, type Tag } from "../provider/tags";

/** Holds the rows, tags and games a catalog answers for. */
export interface CatalogData {
  readonly rows: readonly Row[];
  readonly tags: readonly Tag[];
  readonly games: readonly Game[];
}

/** Lowercases text and drops apostrophes, so "bakers" finds Baker’s Game. */
function fold(text: string): string {
  return text.toLowerCase().replace(/['’]/g, "");
}

/** Returns a query's words, folded, so each can be looked for alone. */
function wordsOf(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}

/** The data the catalog answers for: the site's own, unless a spec's. */
export const CATALOG_DATA = new InjectionToken<CatalogData>("CATALOG_DATA", {
  providedIn: "root",
  factory: () => ({ rows: ROWS, tags: TAGS, games: GAMES }),
});

/** Answers for the games the site lists: finds, groups and searches them. */
@Injectable({ providedIn: "root" })
export class GameCatalog {
  private readonly data = inject(CATALOG_DATA);
  readonly rows = this.data.rows;
  readonly tags = this.data.tags;
  readonly games = this.data.games;

  /**
   * Each row's games: first those no earlier row holds, then the rest, each
   * in the catalog's order, so a row leads with what the page hasn't shown.
   */
  private readonly rowGames: ReadonlyMap<RowId, readonly Game[]> = (() => {
    const shown = new Set<Game>();
    return new Map(
      this.rows.map((row) => {
        const games = this.games.filter((game) => this.holds(row, game));
        const fresh = games.filter((game) => !shown.has(game));
        const again = games.filter((game) => shown.has(game));
        for (const game of fresh) shown.add(game);
        return [row.id, [...fresh, ...again]];
      }),
    );
  })();

  /** Each game's name, folded, which a search ranks first. */
  private readonly nameText: ReadonlyMap<Game, string> = new Map(
    this.games.map((game) => [game, fold(game.name)]),
  );

  /** Each game's name, blurb, aliases, tags and rows, folded for searching. */
  private readonly searchText: ReadonlyMap<Game, string> = new Map(
    this.games.map((game) => [
      game,
      fold(
        [
          game.name,
          game.blurb,
          ...(game.aliases ?? []),
          ...this.tags
            .filter((tag) => game.tags.includes(tag.id))
            .map((tag) => tag.name),
          ...this.rowsOf(game).map((row) => row.name),
        ].join(" "),
      ),
    ]),
  );

  /** Returns the game a slug names, if there is one. */
  findGame(slug: string): Game | undefined {
    return this.games.find((game) => game.slug === slug);
  }

  /** Returns the row an id names, if there is one. */
  findRow(id: string): Row | undefined {
    return this.rows.find((row) => row.id === id);
  }

  /** Returns the rows a game is in, in the home page's order. */
  rowsOf(game: Game): readonly Row[] {
    return this.rows.filter((row) => this.holds(row, game));
  }

  /** Returns a row's games, those no earlier row holds first. */
  gamesIn(id: RowId): readonly Game[] {
    return this.rowGames.get(id) ?? [];
  }

  /**
   * Returns the games that match a search, those whose name matches first,
   * then the rest, each in the catalog's order. Every word of the query has
   * to appear in a game's name, blurb, aliases, tags or rows.
   */
  search(query: string): readonly Game[] {
    const words = wordsOf(query);
    const within = (text = ""): boolean =>
      words.every((word) => text.includes(word));
    const matches = this.games.filter((game) =>
      within(this.searchText.get(game)),
    );
    const named = matches.filter((game) => within(this.nameText.get(game)));
    return [...named, ...matches.filter((game) => !named.includes(game))];
  }

  /** Returns whether a row shows a game. */
  private holds(row: Row, game: Game): boolean {
    return row.shows.some((tag) => game.tags.includes(tag));
  }
}
