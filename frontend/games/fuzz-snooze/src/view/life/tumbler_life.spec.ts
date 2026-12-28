import { type Tumbler, tumbleTellSteps } from "../../rules/hazards/tumblers";
import { tuningAt } from "../../rules/speed";
import { PINNED_TUNING } from "../../rules/tuning";
import { AS_STEPPED } from "../../testing/built_field";
import { sleeperOf, tumblerOf } from "../../testing/field_records";
import { type Feel, PINNED_FEEL } from "../feel";
import { BREATHLESS } from "../testing/layout_and_feel";
import { poseSleeper } from "./flock_life";
import type { Moment } from "./moment";
import { type Pose, createPose } from "./pose";
import { poseTumbler } from "./tumbler_life";

/** The numbers at Slow, where a sleeper rolls out well over to one side of its rock. */
const SLOW = tuningAt("slow", PINNED_TUNING);

/** A feel in which no one rocks before it rolls out, so how it turns as it falls stands alone. */
const UNROCKED: Feel = { ...PINNED_FEEL, rockDegrees: 0 };

/** Returns how a tumbler is posed, as of its last step but for what is named of the moment. */
function posed(tumbler: Partial<Tumbler>, moment: Partial<Moment> = {}): Pose {
  const pose = createPose();
  poseTumbler(pose, tumblerOf({ x: 3, y: 6, ...tumbler }), {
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

  it.each([
    { kind: "light", side: 1 },
    { kind: "sinker", side: -1 },
  ] as const)(
    "leaves its place in the flock as it lay there, a $kind one that falls to the side $side",
    ({ kind, side }) => {
      const lay = createPose();
      const moment = { ...AS_STEPPED, feel: BREATHLESS, tuning: SLOW };
      const rocking = tumbleTellSteps(SLOW) - 1;
      poseSleeper(lay, sleeperOf({ x: 3, y: 6, kind, rocking }), moment);

      const falls = posed({ kind, side, steps: 1 }, { ...moment, share: 0 });

      expect(lay.turnDegrees).toBeGreaterThan(10);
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

      const { turnDegrees } = posed(
        { side, fallSteps, steps: 54 },
        { feel: UNROCKED },
      );

      expect(turnDegrees).toBe(turn);
    },
  );

  it("turns on evenly between two steps", () => {
    const { turnDegrees } = posed(
      { fallSteps: 108, steps: 28 },
      { share: 0.5, feel: UNROCKED },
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
      const { turnDegrees } = posed(
        { fallSteps, steps: fallSteps / 2 },
        { feel: UNROCKED },
      );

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

  it("only comes upright from its rock where a turn takes forever, as with Less motion", () => {
    const feel: Feel = { ...PINNED_FEEL, tumbleTurnMs: Infinity };

    const [leaves, halfway, lands] = [0, 60, 120].map(
      (steps) => posed({ steps }, { feel, tuning: SLOW }).turnDegrees,
    );

    expect(leaves).toBeCloseTo(12.3, 1);
    expect(halfway).toBeCloseTo(6.15, 1);
    expect(lands).toBeCloseTo(0);
  });
});
