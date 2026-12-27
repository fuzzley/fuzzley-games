import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { Field } from "../field/field";
import { joltReaches } from "./reaches";

/** Returns a field of some rows of a flock over your rug, with you at a place on it. */
function fieldWithYouAt(you: number, rows: readonly string[]): Field {
  const field = fieldFrom([...rows, ".........", "........."]);
  field.you.x = you;
  return field;
}

/** Returns the kinds of the sleepers a jolt would wake, the first it strikes first. */
function kindsReached(field: Field): readonly string[] {
  return [...joltReaches(field).keys()].map(({ kind }) => kind);
}

/** Returns a picture's rows over the rug, with each sleeper a jolt would wake drawn as how many its static runs through first. */
function linksIn(rows: readonly string[]): readonly string[] {
  const field = fieldFrom(rows);
  const links = new Map(
    [...joltReaches(field)].map(([{ id }, reach]) => [id, reach.links]),
  );
  const sleepers = field.flock?.sleepers ?? [];
  return rows.slice(0, -1).map((row, fromTop) =>
    Array.from(row, (_, column) => {
      const y = rows.length - 0.5 - fromTop;
      const there = sleepers.find(
        (each) => each.x === column + 0.5 && each.y === y,
      );
      return links.get(there?.id ?? 0) ?? ".";
    }).join(""),
  );
}

describe("a jolt's static", () => {
  it("runs through all of one kind that touch, each by the shortest way", () => {
    expect(
      linksIn([
        "s.sss.s..",
        "s.sys.s..",
        "y.sssy...",
        ".........",
        "...@.....",
      ]),
    ).toEqual(["..343....", "..2.2....", "..101....", "........."]);
  });

  it("doesn't run aslant", () => {
    expect(linksIn(["...s.s...", "....s....", "....@...."])).toEqual([
      ".........",
      "....0....",
    ]);
  });

  it.each([
    ["within 1.2 widths", 0.33, 2],
    ["no farther apart than that", 0.34, 1],
  ])(
    "runs between two that have swung out of line, %s as drawn",
    (_, swayWidth, reached) => {
      const rows = ["....s....", "....s....", ".........", "....@...."];
      // A quarter of a sway, so each row is as far to its side as it goes.
      const field = fieldFrom(rows, {
        flock: { sway: "counter", swayWidth, swaySteps: 4 },
      });
      playSteps(field, 1);
      field.you.x += swayWidth;

      expect(joltReaches(field).size).toBe(reached);
    },
  );

  it.each([
    [
      "the lower of two, though not the nearer",
      4.95,
      ["....s....", ".....y..."],
      "yawner",
    ],
    ["the nearer of two level with each other", 4.95, ["....sd..."], "light"],
    ["the nearer, at your other side", 5.05, ["....sd..."], "deep"],
    [
      "the first in the flock's order of two as near",
      5,
      ["....sd..."],
      "light",
    ],
  ])("strikes %s", (_, you, rows, kind) => {
    const field = fieldWithYouAt(you, rows);

    expect(kindsReached(field)).toEqual([kind]);
  });

  it("strikes the lower of two, whichever is first in the flock's order", () => {
    const field = fieldWithYouAt(4.95, ["....s....", ".....y..."]);
    field.flock?.sleepers.reverse();

    expect(kindsReached(field)).toEqual(["yawner"]);
  });

  it.each([
    ["within 0.6 widths of you, to either side", [3.91, 5.09], ["light"]],
    ["no farther off", [3.89, 5.11], []],
  ])("strikes a sleeper %s", (_, places, kinds) => {
    const reached = places.map((you) =>
      kindsReached(fieldWithYouAt(you, ["....s...."])),
    );

    expect(reached).toEqual([kinds, kinds]);
  });

  it("strikes no one where there is no flock", () => {
    expect(kindsReached(fieldFrom(["....@s..."]))).toEqual([]);
  });
});
