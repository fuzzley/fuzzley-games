import { GAMES } from "./games";
import { ROWS } from "./rows";
import { TAGS } from "./tags";

// The rules every tag keeps, whatever games the catalog lists.
describe("TAGS", () => {
  it("gives every tag its own id", () => {
    const ids = TAGS.map((tag) => tag.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every tag a game", () => {
    const unused = TAGS.filter(
      (tag) => !GAMES.some((game) => game.tags.includes(tag.id)),
    ).map((tag) => tag.id);

    expect(unused).toEqual([]);
  });

  it("puts every game in a row of the home page", () => {
    const homeless = GAMES.filter(
      (game) =>
        !ROWS.some((row) => row.shows.some((tag) => game.tags.includes(tag))),
    ).map((game) => game.slug);

    expect(homeless).toEqual([]);
  });

  it("gives no game the same tag twice", () => {
    const repeated = GAMES.filter(
      (game) => new Set(game.tags).size !== game.tags.length,
    ).map((game) => game.slug);

    expect(repeated).toEqual([]);
  });
});
