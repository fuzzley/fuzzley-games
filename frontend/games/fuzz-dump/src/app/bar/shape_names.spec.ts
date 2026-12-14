import { recordOf } from "@fz/core/records";
import { SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import type { WaitingCounts } from "../../rules/crowd/counts";
import { crowdWords } from "./shape_names";

/** Returns counts with none of any shape but those given. */
function countsOf(some: Partial<Record<ShapeId, number>>): WaitingCounts {
  return { ...recordOf(SHAPE_IDS, () => 0), ...some };
}

describe("crowdWords", () => {
  it("says each shape waiting, one or several, leaving out those with none", () => {
    expect(crowdWords(countsOf({ "stick-3": 2, elbow: 1, square: 1 }))).toBe(
      "2 sticks of 3, 1 elbow, 1 square",
    );
  });

  it("says the shapes in their fixed order, whatever comes next", () => {
    expect(
      crowdWords(countsOf({ "zigzag-left": 1, tee: 3, "hook-right": 1 })),
    ).toBe("3 tees, 1 right hook, 1 left zigzag");
  });

  it("names every shape", () => {
    expect(crowdWords(recordOf(SHAPE_IDS, () => 1))).toBe(
      "1 stick of 3, 1 stick of 4, 1 elbow, 1 square, 1 tee, 1 right hook, " +
        "1 left hook, 1 right zigzag, 1 left zigzag",
    );
  });
});
