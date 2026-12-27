import { fieldFrom, pictureOf, playSteps } from "./field_picture";

/** A picture of one of everything. */
const EVERYTHING = [
  "sy..d..tk",
  "...S.....",
  ".Y.....K.",
  "..o......",
  "......*..",
  "d.....@.k",
];

/** A picture of what stands still of itself. */
const STILL_LIFE = [
  "ss.y.d.tk",
  ".s.......",
  "...S...T.",
  ".........",
  ".........",
  "d.....@.k",
];

describe("fieldFrom", () => {
  it("draws a field that pictureOf draws alike", () => {
    const field = fieldFrom(EVERYTHING);

    expect(pictureOf(field, EVERYTHING.length)).toEqual(EVERYTHING);
  });

  it("puts each thing in the middle of its character", () => {
    const { flock, tumblers, yawns, sparks, rug, you } = fieldFrom(EVERYTHING);

    expect([
      flock?.sleepers[1],
      tumblers[0],
      yawns[0],
      sparks[0],
      rug[1],
      you,
    ]).toMatchObject([
      { x: 1.5, y: 5.5, kind: "yawner" },
      { x: 3.5, y: 4.5, kind: "light" },
      { x: 2.5, y: 2.5 },
      { x: 6.5, y: 1.5 },
      { x: 8.5, kind: "sinker" },
      { x: 6.5 },
    ]);
  });

  it("stands still, as nothing in it was asked for", () => {
    const field = fieldFrom(STILL_LIFE);

    const events = playSteps(field, 600);

    expect({ events, picture: pictureOf(field, STILL_LIFE.length) }).toEqual({
      events: [],
      picture: STILL_LIFE,
    });
  });

  it("has no flock where it draws no one in one, and none comes", () => {
    const field = fieldFrom(["....@...."]);

    playSteps(field, 600);

    expect(field.flock).toBeNull();
  });

  it("keeps a flock of no one while a tumbler is in the air", () => {
    const field = fieldFrom(["....S....", "....@...."]);

    expect(field.flock?.sleepers).toEqual([]);
  });

  it("starts from no draws and the first id, as a game does", () => {
    const field = fieldFrom(["....s....", "....@...."]);

    expect({ draws: field.draws, ids: field.flock?.sleepers[0]?.id }).toEqual({
      draws: 0,
      ids: 1,
    });
  });

  it("plays as its options say", () => {
    const field = fieldFrom(["....s....", "....@...."], {
      seed: 7,
      speed: "slow",
      wave: 5,
      tuning: { lastFew: 1 },
      flock: { sinkSpeed: 0.5 },
    });

    expect(field).toMatchObject({
      seed: 7,
      speed: "slow",
      wave: 5,
      tuning: { lastFew: 1, pace: 0.75 },
      flock: { sinkSpeed: 0.5, columns: 9 },
    });
  });

  it.each([
    ["a row too short", ["....@..."]],
    ["too many rows", Array.from({ length: 15 }, () => ".........")],
    ["what no character draws", ["....x....", "....@...."]],
    ["you over the rug", ["....@....", "........."]],
    ["a yawn on the rug", ["....o...."]],
    ["a tumbler on the rug", ["....S...."]],
  ])("refuses %s", (_, rows) => {
    expect(() => fieldFrom(rows)).toThrow(Error);
  });
});

describe("pictureOf", () => {
  it("refuses to leave out what lies over its rows", () => {
    const field = fieldFrom(EVERYTHING);

    expect(() => pictureOf(field, 5)).toThrow('"s" has no room');
  });

  it.each([
    ["a thing off its side", -0.3, '"o" has no room'],
    ["two things in one width", 6.6, '"@" has no room'],
  ])("refuses to draw %s", (_, x, message) => {
    const field = fieldFrom(["d.....@.k"]);
    field.yawns.push({ x, y: 0.5, lastX: x, lastY: 0.5, fromX: x, steps: 0 });

    expect(() => pictureOf(field)).toThrow(message);
  });
});

describe("playSteps", () => {
  it("steers a field as told, and says what happened in the steps alone", () => {
    const field = fieldFrom(["....@...."]);
    field.events.add("low", 0);

    const events = playSteps(field, 3, { way: 1 });

    expect({ events, steps: field.steps, way: field.steer.way }).toEqual({
      events: [],
      steps: 3,
      way: 1,
    });
  });
});
