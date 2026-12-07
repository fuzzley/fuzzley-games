import type { DustLayers } from "../catalog/elements";
import type { Goal } from "../catalog/goals";
import type { KindId } from "../catalog/kinds";
import type { Fuzzball, Piece } from "../catalog/pieces";
import type { NewThing } from "../levels/level";
import {
  type GoalSaid,
  capitalized,
  describeCleared,
  describeLevelBegun,
  describeOver,
  describeSquare,
  goalCount,
  goalName,
  newThingLine,
  sentences,
} from "./describe";

/** A goal of 20 blue. */
const BLUE: Goal = { what: "gather", kind: "blue", count: 20 };

/** Returns goals as they are said, each with what it still asks for. */
function goalsLeft(
  goals: readonly Goal[],
  left: readonly number[],
): readonly GoalSaid[] {
  return goals.map((goal, place) => ({ goal, left: left[place] ?? 0 }));
}

/** Returns a fuzzball of a kind, plain, uncaged and unburred unless given. */
function fuzzballOf(kind: KindId, wears: Partial<Fuzzball> = {}): Fuzzball {
  return {
    what: "fuzzball",
    id: 1,
    kind,
    special: null,
    caged: false,
    burred: false,
    ...wears,
  };
}

describe("goalName", () => {
  it.each<[Goal, string]>([
    [{ what: "gather", kind: "violet", count: 12 }, "violet"],
    [{ what: "dust" }, "dust"],
    [{ what: "brick" }, "bricks"],
    [{ what: "cage" }, "cages"],
    [{ what: "sleepyhead" }, "sleepyheads"],
  ])("names %j %s", (goal, name) => {
    expect(goalName(goal)).toBe(name);
  });
});

describe("goalCount", () => {
  it.each<[Goal, number, string]>([
    [{ what: "gather", kind: "blue", count: 20 }, 20, "20 blue"],
    [{ what: "dust" }, 16, "16 dust"],
    [{ what: "brick" }, 1, "1 brick"],
    [{ what: "brick" }, 3, "3 bricks"],
    [{ what: "cage" }, 1, "1 cage"],
    [{ what: "cage" }, 2, "2 cages"],
    [{ what: "sleepyhead" }, 1, "1 sleepyhead"],
    [{ what: "sleepyhead" }, 2, "2 sleepyheads"],
  ])("formats %j at %i as %j", (goal, asked, expected) => {
    expect(goalCount(goal, asked)).toBe(expected);
  });
});

describe("sentences", () => {
  it("returns an empty string for no parts", () => {
    expect(sentences([])).toBe("");
  });

  it("capitalizes and punctuates each part as a sentence", () => {
    expect(sentences(["bunch of 3, blue", "6 blue left"])).toBe(
      "Bunch of 3, blue. 6 blue left.",
    );
  });
});

describe("capitalized", () => {
  it("uppercases the first character and leaves the rest untouched", () => {
    expect(capitalized("red, caged")).toBe("Red, caged");
  });
});

describe("newThingLine", () => {
  it("says what you do to make a thing, then what it does", () => {
    expect(newThingLine("dasher")).toBe(
      "Line up 4 to make a dasher. It clears the row or column its fur points along.",
    );
  });

  it.each<[NewThing, string]>([
    [
      "thick-brick",
      "Thick bricks have up to 3 layers. Line up 3 next to one to knock a layer off.",
    ],
    ["cage", "Line up a caged fuzzball to free it."],
  ])("says what a %s asks of you, as the levels lay it", (thing, line) => {
    expect(newThingLine(thing)).toBe(line);
  });
});

describe("describeLevelBegun", () => {
  /** The third of the small levels, Show me, as it begins. */
  const SHOW_ME = {
    level: { number: 3, name: "Show me" },
    goals: goalsLeft(
      [BLUE, { what: "gather", kind: "red", count: 20 }],
      [20, 20],
    ),
    movesLeft: 6,
    wind: null,
  };

  it("says the level's number and name, what its goals ask for and its moves", () => {
    expect(describeLevelBegun(SHOW_ME)).toBe(
      "Level 3, Show me. 20 blue and 20 red. 6 moves.",
    );
  });

  it("says which way the wind blows", () => {
    const wind = { blows: "right", turnsIn: null } as const;

    expect(describeLevelBegun({ ...SHOW_ME, wind })).toBe(
      "Level 3, Show me. 20 blue and 20 red. 6 moves. Wind right.",
    );
  });

  it("says when a wind that turns turns next", () => {
    const wind = { blows: "down", turnsIn: 3 } as const;

    expect(describeLevelBegun({ ...SHOW_ME, wind })).toBe(
      "Level 3, Show me. 20 blue and 20 red. 6 moves. Wind down, turns in 3.",
    );
  });
});

describe("describeCleared", () => {
  it("says the level cleared, its stars and the moves to spare", () => {
    expect(describeCleared(12, 3, 4)).toBe(
      "Level 12 cleared. 3 stars. 4 moves to spare.",
    );
  });

  it("says no moves to spare where there are none", () => {
    expect(describeCleared(2, 1, 0)).toBe("Level 2 cleared. 1 star.");
  });
});

describe("describeOver", () => {
  it.each<[Goal, number, string]>([
    [{ what: "brick" }, 1, "1 brick"],
    [{ what: "brick" }, 3, "3 bricks"],
    [{ what: "sleepyhead" }, 1, "1 sleepyhead"],
    [{ what: "sleepyhead" }, 2, "2 sleepyheads"],
  ])("says the goal %j left at %i as %j", (goal, left, words) => {
    expect(describeOver(goalsLeft([goal], [left]))).toBe(
      `Out of moves. ${words} left.`,
    );
  });

  it("says what each goal not met still asks for", () => {
    const goals: Goal[] = [BLUE, { what: "dust" }, { what: "cage" }];

    expect(describeOver(goalsLeft(goals, [6, 0, 2]))).toBe(
      "Out of moves. 6 blue and 2 cages left.",
    );
  });
});

describe("describeSquare", () => {
  it.each<[string, Piece | null, string]>([
    ["a plain fuzzball", fuzzballOf("red"), "Red"],
    ["a caged one", fuzzballOf("red", { caged: true }), "Red, caged"],
    [
      "a burred one",
      fuzzballOf("amber", { burred: true }),
      "Amber, with a burr",
    ],
    [
      "one caged and burred",
      fuzzballOf("green", { caged: true, burred: true }),
      "Green, caged, with a burr",
    ],
    [
      "a dasher across",
      fuzzballOf("blue", { special: "dasher-across" }),
      "Blue dasher, across",
    ],
    [
      "a dasher down",
      fuzzballOf("blue", { special: "dasher-down" }),
      "Blue dasher, down",
    ],
    ["a puffer", fuzzballOf("violet", { special: "puffer" }), "Violet puffer"],
    ["a wisp", fuzzballOf("pink", { special: "wisp" }), "Pink wisp"],
    ["the frizzball", { what: "frizzball", id: 1 }, "Frizzball"],
    [
      "a brick of 1 layer",
      { what: "brick", id: 1, layers: 1 },
      "Brick, 1 layer",
    ],
    [
      "a brick of 3 layers",
      { what: "brick", id: 1, layers: 3 },
      "Brick, 3 layers",
    ],
    ["a sleepyhead", { what: "sleepyhead", id: 1 }, "Sleepyhead"],
    ["nothing", null, "Empty"],
  ])("names a square holding %s for it", (_, piece, name) => {
    expect(describeSquare({ piece, dust: 0 })).toBe(name);
  });

  it.each<[DustLayers, string]>([
    [1, "Red, on dust"],
    [2, "Red, on thick dust"],
  ])(
    "names %i layers of dust on a square after what it holds",
    (dust, name) => {
      expect(describeSquare({ piece: fuzzballOf("red"), dust })).toBe(name);
    },
  );
});
