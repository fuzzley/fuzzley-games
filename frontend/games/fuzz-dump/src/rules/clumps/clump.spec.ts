import {
  TURNS,
  type Turn,
  distinctTurns,
  nudges,
  squaresOf,
  turned,
  turnedCellsOf,
  turnedOnce,
} from "./clump";
import { SHAPES, SHAPE_IDS } from "./shapes";
import { boxPictureOf } from "./testing/box_picture";

describe("turned()", () => {
  it("turns a tee a quarter clockwise at each turn, in its box", () => {
    const tee = SHAPES.tee;

    const pictures = TURNS.map((turn) => boxPictureOf(turned(tee, turn), 3));

    expect(pictures).toEqual([
      [".#.", "###", "..."],
      [".#.", ".##", ".#."],
      ["...", "###", ".#."],
      [".#.", "##.", ".#."],
    ]);
  });

  it("turns an elbow in its box of 2", () => {
    const elbow = SHAPES.elbow;

    const pictures = TURNS.map((turn) => boxPictureOf(turned(elbow, turn), 2));

    expect(pictures).toEqual([
      ["#.", "##"],
      ["##", "#."],
      ["##", ".#"],
      [".#", "##"],
    ]);
  });

  it("stands a stick of 4 upright in its box's third column", () => {
    expect(boxPictureOf(turned(SHAPES["stick-4"], 1), 4)).toEqual([
      "..#.",
      "..#.",
      "..#.",
      "..#.",
    ]);
  });
});

describe("turnedOnce()", () => {
  it.each<[Turn, 1 | -1, Turn]>([
    [0, 1, 1],
    [3, 1, 0],
    [0, -1, 3],
    [2, -1, 1],
  ])("turns %i a quarter %i to %i", (turn, way, after) => {
    expect(turnedOnce(turn, way)).toBe(after);
  });
});

describe("squaresOf()", () => {
  it("lays the clump's fuzzballs out from its box's top left, in its shape's order", () => {
    const squares = squaresOf({ shape: "tee", turn: 1, at: { x: 4, y: 9 } });

    expect(squares).toEqual([
      { x: 6, y: 10 },
      { x: 5, y: 9 },
      { x: 5, y: 10 },
      { x: 5, y: 11 },
    ]);
  });
});

describe("turnedCellsOf()", () => {
  it("gives where a clump's fuzzballs lie in its box at its turn, wherever the box is", () => {
    const tee = { shape: "tee", turn: 1, at: { x: 4, y: 9 } } as const;

    expect(turnedCellsOf(tee)).toEqual(turned(SHAPES.tee, 1));
  });

  it("gives the same list each time, made once", () => {
    const tee = { shape: "tee", turn: 1, at: { x: 4, y: 9 } } as const;

    expect(turnedCellsOf(tee)).toBe(
      turnedCellsOf({ ...tee, at: { x: 0, y: 0 } }),
    );
  });
});

describe("distinctTurns()", () => {
  it("keeps each turn that looks different, the first of each look", () => {
    const turns = SHAPE_IDS.map((id) => [id, distinctTurns(SHAPES[id])]);

    expect(Object.fromEntries(turns)).toEqual({
      "stick-3": [0, 1],
      "stick-4": [0, 1],
      elbow: [0, 1, 2, 3],
      square: [0],
      tee: [0, 1, 2, 3],
      "hook-right": [0, 1, 2, 3],
      "hook-left": [0, 1, 2, 3],
      "zigzag-right": [0, 1],
      "zigzag-left": [0, 1],
    });
  });
});

describe("nudges()", () => {
  const SQUEEZES = [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: -1, y: -1 },
    { x: 1, y: -1 },
  ];

  it("tries where the clump is, then 1 left, 1 right, 1 up, up and left, and up and right", () => {
    expect(nudges(SHAPES.tee)).toEqual(SQUEEZES);
  });

  it("lets a stick also try 2 left, 2 right and 2 up", () => {
    const tries = [
      ...SQUEEZES,
      { x: -2, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: -2 },
    ];

    expect([nudges(SHAPES["stick-3"]), nudges(SHAPES["stick-4"])]).toEqual([
      tries,
      tries,
    ]);
  });

  it("gives a stick alone the longer tries", () => {
    const counts = SHAPE_IDS.map((id) => [id, nudges(SHAPES[id]).length]);

    expect(Object.fromEntries(counts)).toEqual({
      "stick-3": 9,
      "stick-4": 9,
      elbow: 6,
      square: 6,
      tee: 6,
      "hook-right": 6,
      "hook-left": 6,
      "zigzag-right": 6,
      "zigzag-left": 6,
    });
  });
});
