import { layOut } from "../board/picture";
import type { Level } from "./level";
import { arrivalProblem, levelProblem } from "./level_rules";
import { LEVELS, LEVEL_BRICK_LAYERS, LEVEL_SETS } from "./levels";

/** Every level of the four sets, in the order they are played. */
const EVERY_LEVEL: readonly Level[] = LEVELS.map(({ data }) => data);

describe("the levels", () => {
  it("are the four sets, in the order they are played", () => {
    expect(LEVEL_SETS.map(({ id }) => id)).toEqual([
      "warm-up",
      "bricks-and-bars",
      "bedtime",
      "windy-days",
    ]);
  });

  it("number Warm-up's levels 1 to 9, Bricks and bars' 10 to 18, Bedtime's 19 to 27 and Windy days' 28 to 36, each by its pinned id and name", () => {
    expect(
      LEVELS.map(({ number, data }) => [number, data.id, data.name]),
    ).toEqual([
      [1, "1", "Three's company"],
      [2, "2", "Four across"],
      [3, "3", "Square deal"],
      [4, "4", "Round the bend"],
      [5, "5", "High five"],
      [6, "6", "Better together"],
      [7, "7", "Mind the gap"],
      [8, "8", "Dust-up"],
      [9, "9", "Spring cleaning"],
      [10, "10", "Brick by brick"],
      [11, "11", "Tough crowd"],
      [12, "12", "Swept under"],
      [13, "13", "Jailbreak"],
      [14, "14", "Six of one"],
      [15, "15", "The vault"],
      [16, "16", "Checkerboard"],
      [17, "17", "Tight corners"],
      [18, "18", "Clean sweep"],
      [19, "19", "Lights out"],
      [20, "20", "Bunk beds"],
      [21, "21", "Sleepwalk"],
      [22, "22", "Burr patch"],
      [23, "23", "Sticky situation"],
      [24, "24", "Nap in the thistles"],
      [25, "25", "Dust bunnies"],
      [26, "26", "Long way down"],
      [27, "27", "Pillow fort"],
      [28, "28", "Crosswind"],
      [29, "29", "Updraft"],
      [30, "30", "Weather vane"],
      [31, "31", "Leaf pile"],
      [32, "32", "Kite weather"],
      [33, "33", "Gale"],
      [34, "34", "Burrs on the breeze"],
      [35, "35", "Eye of the storm"],
      [36, "36", "The big bunch"],
    ]);
  });
});

describe("every level of the four sets", () => {
  it.each(EVERY_LEVEL)(
    "keeps the rules a level keeps: level $id, $name",
    (level) => {
      expect(levelProblem(level)).toBeNull();
    },
  );

  it("brings each new thing in alone, in the order the levels are played", () => {
    expect(arrivalProblem(EVERY_LEVEL)).toBeNull();
  });

  it("lays bricks of as many layers as How to play says, each count on some board", () => {
    const layers = new Set(
      EVERY_LEVEL.flatMap(({ board, dust }) =>
        layOut(board, dust).placed.flatMap((square) =>
          square.what === "brick" ? [square.layers] : [],
        ),
      ),
    );

    expect([...layers].sort((a, b) => a - b)).toEqual(LEVEL_BRICK_LAYERS);
  });
});
