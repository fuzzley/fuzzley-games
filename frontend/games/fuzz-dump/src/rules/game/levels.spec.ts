import { PINNED_TIMING } from "../timing";
import { fallMsAt, levelFor, levelUp } from "./levels";
import { newGame } from "./game";

describe("levelFor()", () => {
  it.each([
    [0, 1],
    [9, 1],
    [10, 2],
    [25, 3],
    [140, 15],
    [200, 21],
  ])("puts %i rows at level %i, a level every 10 rows", (rows, level) => {
    expect(levelFor(rows)).toBe(level);
  });
});

describe("fallMsAt()", () => {
  it.each([
    [1, 1000],
    [2, 840],
    [5, 498],
    [10, 208],
    [15, 87],
    [16, 87],
    [21, 87],
  ])(
    "falls a row at level %i in %i ms, as fast as level 15 from there on",
    (level, ms) => {
      expect(fallMsAt(level, PINNED_TIMING)).toBe(ms);
    },
  );

  it("falls a row by the table of a timing handed in, as at its last level past it", () => {
    const timing = { ...PINNED_TIMING, fallMsByLevel: [700, 300, 100] };

    expect([fallMsAt(2, timing), fallMsAt(9, timing)]).toEqual([300, 100]);
  });
});

describe("levelUp()", () => {
  it("sets the level the cleared rows have reached and has the shapes of each level passed join the crowd", () => {
    const game = newGame(7);
    game.rows = 25;
    game.crowd = ["tee"];

    levelUp(game);

    expect({ level: game.level, crowd: game.crowd }).toEqual({
      level: 3,
      crowd: ["tee", "hook-right", "hook-left", "zigzag-right", "zigzag-left"],
    });
  });

  it("has no shape join where the level stays", () => {
    const game = newGame(7);
    game.rows = 9;
    game.crowd = ["tee"];

    levelUp(game);

    expect({ level: game.level, crowd: game.crowd }).toEqual({
      level: 1,
      crowd: ["tee"],
    });
  });
});
