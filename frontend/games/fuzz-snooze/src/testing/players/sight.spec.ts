import type { Field } from "../../rules/field/field";
import type { Sleeper } from "../../rules/flock/flock";
import { builtField } from "../built_field";
import { fieldFrom } from "../field_picture";
import { clearOf, openSleepers, swingOf, threatsTo } from "./sight";

/** Returns the first sleeper of a field's flock. */
function sleeperIn({ flock }: Field): Sleeper {
  const sleeper = flock?.sleepers[0];
  if (sleeper === undefined) throw new Error("No one is asleep in the flock.");
  return sleeper;
}

describe("openSleepers", () => {
  it("returns the lowest of each column, in the flock's order, whatever its row", () => {
    const field = fieldFrom([
      "sys......",
      "t.d......",
      "..k......",
      ".........",
      "....@....",
    ]);

    const open = openSleepers(field);

    expect(open.map(({ kind }) => kind)).toEqual([
      "yawner",
      "tumbler",
      "sinker",
    ]);
  });

  it("returns no one between two flocks", () => {
    expect(openSleepers(builtField())).toEqual([]);
  });
});

describe("swingOf", () => {
  // A spark climbs the 5.5 widths from the rug's top to the sleeper in 33
  // steps, at 10 widths a second.
  it.each([
    { sways: "from its middle to its farthest right", steps: 0, swing: 0.8 },
    { sways: "from its middle to its farthest left", steps: 66, swing: -0.8 },
  ])(
    "returns how far a sleeper swings while a spark climbs to it: $sways",
    ({ steps, swing }) => {
      const sky = Array.from({ length: 5 }, () => ".........");
      const field = fieldFrom(["....s....", ...sky, "....@...."], {
        flock: { swayWidth: 0.8, swaySteps: 132, steps },
      });

      expect(swingOf(field, sleeperIn(field))).toBeCloseTo(swing, 10);
    },
  );
});

describe("threatsTo", () => {
  it("returns each yawn and tumbler due in time, the yawns first, with where it is headed", () => {
    const { yawns, tumblers, ...rest } = builtField({
      you: { x: 4 },
      yawns: [{ x: 4.3, y: 2.9, fromX: 4.6 }],
      tumblers: [{ x: 6, y: 3, toX: 3.2, fallSteps: 100, steps: 41 }],
    });

    const threats = threatsTo({ ...rest, yawns, tumblers }, 1000);

    expect(threats).toEqual([
      { thing: yawns[0], x: 4.6 },
      { thing: tumblers[0], x: 3.2 },
    ]);
  });

  it("leaves out what is due later", () => {
    const field = builtField({
      you: { x: 4 },
      yawns: [{ x: 4, y: 3.1 }],
      tumblers: [{ x: 4, y: 3, fallSteps: 100, steps: 39 }],
    });

    expect(threatsTo(field, 1000)).toEqual([]);
  });

  it("takes a yawn on a late wave to be as slow as any, which it is not", () => {
    const field = fieldFrom(
      ["....o....", ".........", ".........", "....@...."],
      { wave: 15 },
    );

    expect(threatsTo(field, 1000)).toEqual([]);
  });

  it("leaves out what is headed past you, however near it is now", () => {
    const field = builtField({
      you: { x: 4 },
      yawns: [
        { x: 4, y: 2, fromX: 2.9 },
        { x: 4, y: 2, fromX: 5.1 },
      ],
      tumblers: [{ x: 4, y: 2, toX: 5.1, fallSteps: 10, steps: 5 }],
    });

    expect(threatsTo(field, 1000)).toEqual([]);
  });
});

describe("clearOf", () => {
  it.each([
    {
      where: "to the right, the nearer side",
      x: 4.2,
      nappers: [],
      headed: 4,
      to: 5.4,
    },
    {
      where: "to the left, the nearer side",
      x: 3.8,
      nappers: [],
      headed: 4,
      to: 2.6,
    },
    { where: "off the left wall", x: 1, nappers: [], headed: 1.5, to: 2.9 },
    { where: "off the right wall", x: 8, nappers: [], headed: 7.5, to: 6.1 },
    { where: "off a napper", x: 3.8, nappers: [2], headed: 4, to: 5.4 },
    {
      where: "to the right with no room on either side",
      x: 3,
      nappers: [4],
      headed: 1.8,
      to: 3.2,
    },
  ])("returns a place $where", ({ x, nappers, headed, to }) => {
    const field = builtField({
      you: { x },
      rug: nappers.map((napper) => ({ x: napper })),
    });

    expect(clearOf(headed, field)).toBeCloseTo(to, 10);
  });
});
