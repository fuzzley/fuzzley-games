import type { You } from "../../rules/you/you";
import { STEP_MS } from "../../rules/stepper";
import {
  AS_STEPPED,
  type FieldParts,
  builtField,
} from "../../testing/built_field";
import { type Feel, PINNED_FEEL, feelFor } from "../feel";
import { BREATHLESS } from "../testing/layout_and_feel";
import { momentOf } from "./moment";
import { type Pose, createPose } from "./pose";
import { YourLife } from "./your_life";

/** How far you slide in a step, at full speed. */
const SLIDE = 0.1;

/** Your static once it is full, in steps of sliding. */
const FULL_STATIC = 720;

/** Returns how you are posed on a field at a moment of play, by what has posed you so far. */
function poseAt(
  life: YourLife,
  parts: FieldParts,
  playMs: number,
  feel: Feel = PINNED_FEEL,
): Pose {
  const field = builtField(parts);
  const pose = createPose();
  const moment = momentOf({ field, alpha: 1, playMs }, feel, -Infinity, null);
  life.pose(pose, field, moment);
  return pose;
}

/** Returns how you are posed as you have been a certain way for a while. */
function posed(you: Partial<You>, parts: FieldParts = {}, feel?: Feel): Pose {
  return poseAt(new YourLife(), { ...parts, you }, 0, feel);
}

describe("YourLife", () => {
  it("stands you upright in the middle of the rug, awake, looking up, with your fur at rest", () => {
    expect(posed({ x: 3 })).toEqual({
      x: 3,
      y: 0.5,
      wide: 1,
      tall: 1,
      turnDegrees: 0,
      alpha: 1,
      lift: 0,
      face: "open",
      lookAside: 0,
      lookUp: 0.025,
    });
  });

  it("draws you between your last place and your place", () => {
    const field = builtField({ you: { lastX: 2, x: 4 } });
    const pose = createPose();

    new YourLife().pose(pose, field, { ...AS_STEPPED, share: 0.25 });

    expect(pose.x).toBe(2.5);
  });

  describe("as you slide", () => {
    it.each([
      { way: "right", lastX: 4, x: 4 + SLIDE, sign: 1 },
      { way: "left", lastX: 4, x: 4 - SLIDE, sign: -1 },
    ])("leans and looks to the $way", ({ lastX, x, sign }) => {
      const { turnDegrees, lookAside } = posed({ lastX, x });

      expect(turnDegrees).toBeCloseTo(sign * 8.4);
      expect(lookAside).toBeCloseTo(sign * 0.02);
    });

    it("leans no more than 10 degrees, however fast", () => {
      expect(posed({ lastX: 4, x: 5 }).turnDegrees).toBe(10);
    });

    it("comes 63% of the way to a lean in 70 ms, and stands up again as gently", () => {
      const life = new YourLife();
      const sliding = { you: { lastX: 4, x: 4 + SLIDE } };
      poseAt(life, {}, 0);

      const leaning = poseAt(life, sliding, 70);
      const standing = poseAt(life, {}, 140);

      expect(leaning.turnDegrees).toBeCloseTo(8.4 * 0.632, 2);
      expect(leaning.lookAside).toBeCloseTo(0.02 * 0.632, 4);
      expect(standing.turnDegrees).toBeCloseTo(8.4 * 0.632 * 0.368, 2);
    });

    it("comes as far by a time however many frames it takes", () => {
      const sliding = { you: { lastX: 4, x: 4 + SLIDE } };
      const [few, many] = [new YourLife(), new YourLife()];
      for (const life of [few, many]) poseAt(life, {}, 0);

      for (let ms = STEP_MS; ms < 99; ms += STEP_MS) poseAt(many, sliding, ms);

      expect(poseAt(many, sliding, 100).turnDegrees).toBeCloseTo(
        poseAt(few, sliding, 100).turnDegrees,
      );
    });
  });

  describe("as you push a napper", () => {
    it.each([
      { way: "right", pushing: 1, sign: 1 },
      { way: "left", pushing: -1, sign: -1 },
    ] as const)(
      "leans 8 degrees into it and looks at it, to the $way, though you stand still",
      ({ pushing, sign }) => {
        expect(posed({ pushing })).toMatchObject({
          turnDegrees: sign * 8,
          lookAside: sign * 0.02,
        });
      },
    );
  });

  it.each(["waiting", "over"] as const)(
    "stands you upright while the field is %s, whatever your last step was",
    (still) => {
      const { turnDegrees, lookAside } = posed(
        { lastX: 4, x: 4 + SLIDE, pushing: 1 },
        { [still]: true },
      );

      expect(turnDegrees).toBe(0);
      expect(lookAside).toBe(0);
    },
  );

  it("never leans you with Less motion, but still has you look where you go", () => {
    const { turnDegrees, lookAside } = posed(
      { lastX: 4, x: 4 + SLIDE, pushing: 1 },
      {},
      feelFor(PINNED_FEEL, false),
    );

    expect(turnDegrees).toBe(0);
    expect(lookAside).toBeCloseTo(0.02);
  });

  it("stands your fur full out sooner where static fills in less long", () => {
    const { lift } = posed({ static: 360 }, { tuning: { staticMs: 6000 } });

    expect(lift).toBe(1.6);
  });

  it("raises your fur with your static, to 1.6 as it is full", () => {
    const lifts = [0, 0.25, 0.5, 1].map(
      (share) => posed({ static: share * FULL_STATIC }).lift,
    );

    expect(lifts).toEqual([0, 0.4, 0.8, 1.6]);
  });

  describe("while drowsy", () => {
    it("shuts one eye, drops your fur and sags 10%", () => {
      expect(posed({ drowsy: 40, static: 90 })).toMatchObject({
        face: "peeking",
        lift: 0,
        wide: 1.06,
        tall: 0.9,
      });
    });

    it("looks down", () => {
      expect(posed({ drowsy: 40 }).lookUp).toBeCloseTo(-0.01);
    });

    it("sags over a few frames, not at once", () => {
      const life = new YourLife();
      poseAt(life, {}, 0);

      const { tall } = poseAt(life, { you: { drowsy: 60 } }, 70);

      expect(tall).toBeCloseTo(1 - 0.1 * 0.632, 3);
    });
  });

  it("opens your eyes wide once you are wide awake", () => {
    expect(posed({ wide: 20 })).toMatchObject({ face: "wide", tall: 1 });
  });

  it("nods you off as the flock settles, your eyes shut at once", () => {
    const field = builtField({ over: true });
    const pose = createPose();

    new YourLife().pose(pose, field, {
      ...AS_STEPPED,
      settled: 0.5,
      feel: BREATHLESS,
    });

    expect(pose.face).toBe("asleep");
    expect(pose.tall).toBeCloseTo(0.95);
  });

  it("sleeps on once the game is over, sagging and breathing", () => {
    const life = new YourLife();
    const over = { over: true, you: { static: FULL_STATIC, wide: 9 } };

    const poses = [0, 714, 1428, 2142].map((ms) => poseAt(life, over, ms));

    expect(poses[0]).toMatchObject({ face: "asleep", lift: 0 });
    const talls = poses.map(({ tall }) => tall);
    expect(Math.max(...talls) - Math.min(...talls)).toBeGreaterThan(0.02);
    expect((Math.max(...talls) + Math.min(...talls)) / 2).toBeCloseTo(0.9, 2);
  });
});
