import { itemAt } from "@fz/core/records";
import { faultsOf } from "./faults";
import { FLOCKS, type FlockPlan } from "../flocks";

/** The first wave's flock, which is sound. */
const SOUND = itemAt(FLOCKS, 0);

/** Returns the faults of the first wave's flock, changed. */
function faultsWith(change: Partial<FlockPlan>): readonly string[] {
  return faultsOf([{ ...SOUND, ...change }]);
}

describe("faultsOf", () => {
  it("finds nothing wrong with the flocks the waves bring", () => {
    expect(faultsOf(FLOCKS)).toEqual([]);
  });

  it.each<[string, Partial<FlockPlan>, string]>([
    [
      "too tall",
      { rows: [...SOUND.rows, ".......", ".......", "......."] },
      "6 rows",
    ],
    [
      "with a row too short",
      { rows: ["ss...ss", "ss..ss", "ss...ss", "ss...ss"] },
      "a row not 7 places wide",
    ],
    [
      "that sways too near a wall",
      { swayWidth: 0.95 },
      "sways too near a wall",
    ],
    [
      "of a kind no letter names",
      { rows: [".ssxss.", "sss.sss", ".ss.ss."] },
      'no kind is "x"',
    ],
    [
      "with a yawner too soon",
      { rows: [".ss.ss.", "sssysss", ".ss.ss."] },
      "a yawner before wave 2",
    ],
    [
      "with a deep sleeper too soon",
      { rows: [".ss.ss.", "sssdsss", ".ss.ss."] },
      "a deep before wave 3",
    ],
    [
      "with a tumbler too soon",
      { rows: [".ss.ss.", "ssstsss", ".ss.ss."] },
      "a tumbler before wave 4",
    ],
    [
      "with a sinker too soon",
      { rows: [".ss.ss.", "sssksss", ".ss.ss."] },
      "a sinker before wave 6",
    ],
    [
      "of one group",
      { rows: [".ss.ss.", "sssssss", ".ss.ss."] },
      "15 of a kind touch at the most",
    ],
    [
      "with 8 of a kind that touch",
      { rows: [".ss.ss.", "sss.sss", ".ss.sss"] },
      "8 of a kind touch at the most",
    ],
    [
      "with no group worth a jolt",
      { rows: ["sss.ss.", "...s..s", "ss...s."] },
      "3 of a kind touch at the most",
    ],
  ])("finds a flock %s", (_, change, fault) => {
    expect(faultsWith(change)).toEqual([`wave 1: ${fault}`]);
  });
});
