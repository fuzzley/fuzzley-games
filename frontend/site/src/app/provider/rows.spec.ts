import { GAMES } from "./games";
import { ROWS, rowShows } from "./rows";
import { TAGS } from "./tags";

// The rules every row keeps, whatever games the catalog lists.
describe("ROWS", () => {
  it("gives every row its own id", () => {
    const ids = ROWS.map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("shows or groups each tag in one row at most", () => {
    const tags = ROWS.flatMap((row) => [...row.shows, ...row.groups]);

    expect(new Set(tags).size).toBe(tags.length);
  });

  it("gives no tag with a page of its own a row's id", () => {
    const rowIds = ROWS.map((row): string => row.id);
    const placed = new Set<string>(
      ROWS.flatMap((row) => [...row.shows, ...row.groups]),
    );

    expect(
      TAGS.filter((tag) => !placed.has(tag.id) && rowIds.includes(tag.id)),
    ).toEqual([]);
  });

  it("holds a game in every row", () => {
    const empty = ROWS.filter(
      (row) => !GAMES.some((game) => rowShows(row, game)),
    ).map((row) => row.id);

    expect(empty).toEqual([]);
  });

  it("puts every game of a row that groups its games in exactly one group", () => {
    const loose = ROWS.filter((row) => row.groups.length > 0).flatMap((row) =>
      GAMES.filter(
        (game) =>
          rowShows(row, game) &&
          row.groups.filter((group) => game.tags.includes(group)).length !== 1,
      ).map((game) => game.slug),
    );

    expect(loose).toEqual([]);
  });
});
