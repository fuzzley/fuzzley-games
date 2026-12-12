import { Injectable, InjectionToken, inject } from "@angular/core";
import type { Game } from "../model/game";
import { ROWS, type Row, type RowId, rowShows } from "../provider/rows";
import { GAMES } from "../provider/games";
import { TAGS, type Tag, type TagId } from "../provider/tags";

/** Holds the rows, tags and games a catalog answers for. */
export interface CatalogData {
  readonly rows: readonly Row[];
  readonly tags: readonly Tag[];
  readonly games: readonly Game[];
}

/** Describes one of a game's tags as its page shows it, with where it leads. */
export interface TagChip {
  readonly tag: Tag;
  /** The row that shows the tag, or null. */
  readonly row: Row | null;
  /** The page it leads to, as the router's commands. */
  readonly link: readonly string[];
  /** The heading on that page it leads to, if any. */
  readonly fragment: string | undefined;
}

/** Describes a heading on a row's page, and the games under it. */
export interface CategoryGroup {
  readonly tag: Tag;
  readonly games: readonly Game[];
}

/** Describes what a /category/<id> page lists: a row's games, or a tag's. */
export interface CategoryPage {
  readonly name: string;
  /** The line under its name, or null for a tag's page, whose name says it. */
  readonly description: string | null;
  /** The row it lists, or null for a tag's page. */
  readonly row: Row | null;
  readonly games: readonly Game[];
  /**
   * Its games under a heading for each tag its row groups by that some game
   * carries, in the row's order. Empty for a page that is one grid.
   */
  readonly groups: readonly CategoryGroup[];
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
        const games = this.games.filter((game) => rowShows(row, game));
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

  /**
   * Returns what the /category/<id> page lists: a row's games, or those of a
   * tag no row shows or groups, as the others lead to their row's page.
   */
  findCategory(id: string): CategoryPage | undefined {
    const row = this.findRow(id);
    if (row) {
      const { name, description } = row;
      const games = this.gamesIn(row.id);
      const groups = row.groups.flatMap((group) => {
        const tag = this.tags.find((candidate) => candidate.id === group);
        const grouped = games.filter((game) => game.tags.includes(group));
        return tag && grouped.length > 0 ? [{ tag, games: grouped }] : [];
      });
      return { name, description, row, games, groups };
    }
    const tag = this.tags.find(
      (candidate) =>
        candidate.id === id &&
        !this.rows.some(
          (other) =>
            other.shows.includes(candidate.id) ||
            other.groups.includes(candidate.id),
        ),
    );
    return tag
      ? {
          name: tag.name,
          description: null,
          row: null,
          games: this.gamesTagged(tag.id),
          groups: [],
        }
      : undefined;
  }

  /** Returns the games that carry a tag, in the catalog's order. */
  gamesTagged(id: TagId): readonly Game[] {
    return this.games.filter((game) => game.tags.includes(id));
  }

  /**
   * Returns a game's tags as its page shows them: first those a row shows,
   * leading to its page, in the rows' order; then the rest, in the tags'
   * order, a tag a row groups leading to its heading on the row's page and
   * any other to a page of its own.
   */
  chipsOf(game: Game): readonly TagChip[] {
    const carried = this.tags.filter((tag) => game.tags.includes(tag.id));
    const shown = this.rows.flatMap((row) =>
      carried
        .filter((tag) => row.shows.includes(tag.id))
        .map((tag) => ({
          tag,
          row,
          link: ["/category", row.id],
          fragment: undefined,
        })),
    );
    const rest = carried
      .filter((tag) => !shown.some((chip) => chip.tag === tag))
      .map((tag) => {
        const grouping = this.rows.find((row) => row.groups.includes(tag.id));
        return {
          tag,
          row: null,
          link: ["/category", grouping?.id ?? tag.id],
          fragment: grouping ? tag.id : undefined,
        };
      });
    return [...shown, ...rest];
  }

  /** Returns the rows a game is in, in the home page's order. */
  rowsOf(game: Game): readonly Row[] {
    return this.rows.filter((row) => rowShows(row, game));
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
}
