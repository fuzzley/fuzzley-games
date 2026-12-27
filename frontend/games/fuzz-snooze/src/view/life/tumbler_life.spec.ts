import type { Tumbler } from "../../rules/hazards/tumblers";
import { AS_STEPPED, sleeperOf, tumblerOf } from "../../testing/built_field";
import { type Feel, PINNED_FEEL } from "../feel";
import { poseSleeper } from "./flock_life";
import type { Moment } from "./moment";
import { type Pose, createPose } from "./pose";
import { poseTumbler } from "./tumbler_life";

/** A feel in which no one breathes, so a sleeper lies as wide and as tall as it does on average. */
const BREATHLESS: Feel = { ...PINNED_FEEL, breath: 0 };

/** Returns how a tumbler is posed, as of its last step but for what is named of the moment. */
function posed(tumbler: Partial<Tumbler>, moment: Partial<Moment> = {}): Pose {
  const pose = createPose();
  poseTumbler(pose, tumblerOf({ x: 3, y: 6, ...tumbler }, 0), {
    ...AS_STEPPED,
    ...moment,
  });
  return pose;
}

describe("poseTumbler", () => {
  it("falls asleep, between its last place and its place", () => {
    const pose = posed({ lastX: 2, lastY: 7 }, { share: 0.5 });

    expect(pose).toMatchObject({ x: 2.5, y: 6.5, face: "asleep", lift: 0 });
  });

  it.each(["light", "sinker"] as const)(
    "leaves its place in the flock as it lay there, a %s one",
    (kind) => {
      const lay = createPose();
      const moment = { ...AS_STEPPED, feel: BREATHLESS };
      poseSleeper(lay, sleeperOf({ x: 3, y: 6, kind }, 0), moment);

      const falls = posed({ kind, steps: 1 }, { share: 0, feel: BREATHLESS });

      expect(falls).toEqual(lay);
    },
  );

  it("is curled up round as it lands, a sinker no longer hanging", () => {
    const { y, wide, tall } = posed({ kind: "sinker", steps: 120 });

    expect([y, wide, tall]).toEqual([6, 1, 1]);
  });

  it.each([
    { side: 1, turn: 360 },
    { side: -1, turn: -360 },
  ] as const)(
    "turns right round about every 900 ms, to the side it swings to ($side)",
    ({ side, turn }) => {
      const fallSteps = 108;

      expect(posed({ side, fallSteps, steps: 54 }).turnDegrees).toBe(turn);
    },
  );

  it("turns on evenly between two steps", () => {
    const { turnDegrees } = posed(
      { fallSteps: 108, steps: 28 },
      { share: 0.5 },
    );

    expect(turnDegrees).toBeCloseTo((720 * 27.5) / 108);
  });

  it.each([
    { fallSteps: 26, turn: 0 },
    { fallSteps: 70, turn: 180 },
    { fallSteps: 90, turn: 360 },
  ])(
    "turns the whole number of times nearest to 900 ms each: by $turn degrees halfway down $fallSteps steps",
    ({ fallSteps, turn }) => {
      const { turnDegrees } = posed({ fallSteps, steps: fallSteps / 2 });

      expect(turnDegrees).toBeCloseTo(turn);
    },
  );

  it.each([36, 70, 120, 230])(
    "lands upright however long it falls (%i steps)",
    (fallSteps) => {
      const { turnDegrees } = posed({ fallSteps, steps: fallSteps });

      expect(turnDegrees % 360).toBe(0);
    },
  );

  it("falls without a turn where a turn takes forever, as with Less motion", () => {
    const feel: Feel = { ...PINNED_FEEL, tumbleTurnMs: Infinity };

    expect(posed({ steps: 50 }, { feel }).turnDegrees).toBe(0);
  });
});
