import { fits } from "../rules/tray/landing";
import { pictureOf } from "./board_picture";
import { SCENE_NAMES, gameOfScene } from "./scenes";

describe("gameOfScene()", () => {
  it("sets a game up on a board as its page set it up, the clump at the row it comes in on", () => {
    const game = gameOfScene("the-pocket");

    expect({
      tray: pictureOf(game.tray, 4),
      clump: game.clump,
      next: game.next,
      crowd: game.crowd,
      pocket: game.pocket,
      counts: [game.score, game.rows, game.level, game.static],
      nextId: game.nextId,
    }).toEqual({
      tray: ["........", "66......", "66.2233.", "1442233."],
      clump: { shape: "zigzag-left", turn: 0, at: { x: 2, y: 0 } },
      next: "stick-3",
      crowd: [
        "square",
        "tee",
        "elbow",
        "stick-4",
        "hook-right",
        "hook-left",
        "zigzag-right",
      ],
      pocket: "stick-4",
      counts: [3100, 21, 3, 5],
      nextId: 16,
    });
  });

  it.each(SCENE_NAMES)("sets %s's clump where it has room", (name) => {
    const { tray, clump } = gameOfScene(name);

    expect(clump !== null && fits(tray, clump)).toBe(true);
  });
});
