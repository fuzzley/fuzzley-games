import { GAMES } from "./games";
import { ROWS } from "./rows";

// The rules every row keeps, whatever games the catalog lists.
describe("ROWS", () => {
  it("gives every row its own id", () => {
    const ids = ROWS.map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("holds a game in every row", () => {
    const empty = ROWS.filter(
      (row) =>
        !GAMES.some((game) => row.shows.some((tag) => game.tags.includes(tag))),
    ).map((row) => row.id);

    expect(empty).toEqual([]);
  });

  it("puts every game of a row that groups its games in exactly one group", () => {
    const loose = ROWS.filter((row) => row.groups.length > 0).flatMap((row) =>
      GAMES.filter(
        (game) =>
          row.shows.some((tag) => game.tags.includes(tag)) &&
          row.groups.filter((group) => game.tags.includes(group)).length !== 1,
      ).map((game) => game.slug),
    );

    expect(loose).toEqual([]);
  });
});
