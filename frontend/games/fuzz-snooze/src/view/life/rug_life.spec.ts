import { PINNED_TUNING } from "../../rules/tuning";
import { AS_STEPPED } from "../../testing/built_field";
import { PINNED_FEEL } from "../feel";
import type { Moment } from "./moment";
import { type Pose, createPose } from "./pose";
import { poseNapper } from "./rug_life";

/** How many steps a push takes to wake a napper. */
const PUSH_STEPS = 48;

/** Returns how a napper at 4 is posed that has been pushed so many steps, with you at a place. */
function posed(
  { pushed = 0, yourX = 3, id = 1 } = {},
  moment: Partial<Moment> = {},
): Pose {
  const pose = createPose();
  poseNapper(pose, { id, kind: "light", x: 4, pushed }, yourX, {
    ...AS_STEPPED,
    feel: { ...PINNED_FEEL, breath: 0 },
    ...moment,
  });
  return pose;
}

describe("poseNapper", () => {
  it("sags on the rug, asleep, a little under its middle", () => {
    expect(posed()).toMatchObject({
      x: 4,
      y: 0.47,
      wide: 1.06,
      tall: 0.9,
      turnDegrees: 0,
      face: "asleep",
      lift: 0,
    });
  });

  it("breathes as the flock does, on a beat of its own", () => {
    const { feel } = AS_STEPPED;
    const starts = posed({ id: 1 }, { feel });
    const later = posed({ id: 1 }, { feel, playMs: 700 });
    const other = posed({ id: 2 }, { feel });

    expect(starts.wide + starts.tall).toBeCloseTo(1.96);
    expect(later.wide).not.toBeCloseTo(starts.wide, 3);
    expect(other.wide).not.toBeCloseTo(starts.wide, 3);
  });

  it.each([
    { at: "its left", yourX: 3, leans: 8 },
    { at: "its right", yourX: 5, leans: -8 },
  ])(
    "leans 8 degrees away from you at $at as it is about to wake, its fur half on end",
    ({ yourX, leans }) => {
      expect(posed({ pushed: PUSH_STEPS, yourX })).toMatchObject({
        turnDegrees: leans,
        lift: 0.5,
      });
    },
  );

  it("leans and raises its fur by how far you have pushed it", () => {
    expect(posed({ pushed: PUSH_STEPS / 2 })).toMatchObject({
      turnDegrees: 4,
      lift: 0.25,
    });
  });

  it("is about to wake sooner where a push takes less long", () => {
    const tuning = { ...PINNED_TUNING, pushMs: 400 };

    const { turnDegrees } = posed({ pushed: PUSH_STEPS / 2 }, { tuning });

    expect(turnDegrees).toBe(8);
  });

  it("comes to rest as the flock settles, a push of yours left off", () => {
    const pushed = PUSH_STEPS;

    const [half, settled] = [0.5, 1].map((share) =>
      posed({ pushed }, { settled: share }),
    );

    expect(half).toMatchObject({ turnDegrees: 4, lift: 0.25 });
    expect(settled).toMatchObject({ turnDegrees: 0, lift: 0 });
  });

  it("leans no further once the push is over", () => {
    expect(posed({ pushed: 2 * PUSH_STEPS })).toMatchObject({
      turnDegrees: 8,
      lift: 0.5,
    });
  });
});
