import type { Clump } from "../../rules/clumps/clump";
import { pictureOf, trayFrom } from "../board_picture";
import { gameOn } from "../game_on";
import { costOf } from "./cost";
import { loadedDice } from "./dice";
import { type Place, choiceOf, placesOf } from "./places";

/** A floor row with its last square empty, which a stick of 3 standing in it fills. */
const GAP_AT_RIGHT = ["1111111."];

/** A lid across the sky's lower row, its last square open, so a square comes to rest reaching above the sky wherever it comes down. */
const SKY_LID = ["1111111.", ...Array.from({ length: 14 }, () => "........")];

/** Returns places' clumps as turns and the columns of their boxes' left sides, such as "1.-1" for turn 1, its box's left a column past the wall. */
function turnsAndColumns(places: readonly Place[]): readonly string[] {
  return places.map(
    ({ clump }) => `${String(clump.turn)}.${String(clump.at.x)}`,
  );
}

describe("placesOf()", () => {
  it("lists a place for each column a shape comes down, from the left wall", () => {
    const places = placesOf(gameOn([], null), "square");

    expect(places.map(({ clump }) => clump)).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((x): Clump => ({
        shape: "square",
        turn: 0,
        at: { x, y: 14 },
      })),
    );
  });

  it("lists each of a shape's turns that look different, a turn's places together", () => {
    const places = placesOf(gameOn([], null), "stick-3");

    expect(turnsAndColumns(places)).toEqual([
      ...["0.0", "0.1", "0.2", "0.3", "0.4", "0.5"],
      ...["1.-1", "1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6"],
    ]);
  });

  it("starts each turn's places as far past the left wall as its box is wide", () => {
    // A stick of 4 standing lies in its box's third column.
    const places = placesOf(gameOn([], null), "stick-4");

    expect(
      turnsAndColumns(places).filter((place) => place.startsWith("1.")),
    ).toEqual(["1.-2", "1.-1", "1.0", "1.1", "1.2", "1.3", "1.4", "1.5"]);
  });

  it("clears the rows a place fills, lets what they cut loose fall, and weighs the tray it leaves", () => {
    const places = placesOf(gameOn(GAP_AT_RIGHT, null), "stick-3");

    expect(places.at(-1)).toEqual({
      clump: { shape: "stick-3", turn: 1, at: { x: 6, y: 13 } },
      cost: costOf(trayFrom([".......4", ".......4"]), 1),
      rows: 1,
      tray: trayFrom([".......4", ".......4"], 8),
    });
  });

  it("leaves out each place where the clump would rest reaching above the sky", () => {
    expect(placesOf(gameOn(SKY_LID, null), "square")).toEqual([]);
  });

  it("leaves the game's tray as it was", () => {
    const game = gameOn(GAP_AT_RIGHT, null);

    placesOf(game, "stick-3");

    expect(pictureOf(game.tray, 1)).toEqual(GAP_AT_RIGHT);
  });
});

describe("choiceOf()", () => {
  it("takes the place that costs least on a roll under its care", () => {
    const place = choiceOf(
      gameOn(GAP_AT_RIGHT, null),
      "stick-3",
      0.75,
      loadedDice([0.5]),
    );

    expect(place?.clump).toEqual({
      shape: "stick-3",
      turn: 1,
      at: { x: 6, y: 13 },
    });
  });

  it("goes on to the next on each roll at or over its care, places that cost alike in placesOf()'s order", () => {
    // From the least, the stick stands in the gap, or lies at column 0,
    // then at 1, 2, 3 or 4 at the same cost.
    const place = choiceOf(
      gameOn(GAP_AT_RIGHT, null),
      "stick-3",
      0.75,
      loadedDice([0.75, 0.9, 0.1]),
    );

    expect(place?.clump).toEqual({
      shape: "stick-3",
      turn: 0,
      at: { x: 1, y: 13 },
    });
  });

  it("takes the last place, rolling no more, once every roll has been at or over its care", () => {
    // Of a square's 7 places, the two by the walls cost least, then the
    // five between from the left; 6 rolls go on to the last.
    const place = choiceOf(
      gameOn([], null),
      "square",
      0.5,
      loadedDice([0.9, 0.9, 0.9, 0.9, 0.9, 0.9]),
    );

    expect(place?.clump.at).toEqual({ x: 5, y: 14 });
  });

  it("chooses none, rolling nothing, for a shape with no place", () => {
    expect(choiceOf(gameOn(SKY_LID, null), "square", 1, loadedDice([]))).toBe(
      null,
    );
  });
});
