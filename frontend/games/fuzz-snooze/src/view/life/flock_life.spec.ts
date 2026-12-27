import type { Sleeper } from "../../rules/flock/flock";
import { STEP_MS } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { AS_STEPPED, sleeperOf } from "../../testing/built_field";
import { PINNED_FEEL } from "../feel";
import { poseSleeper } from "./flock_life";
import type { Moment } from "./moment";
import { type Pose, createPose } from "./pose";

/** A feel whose sleepers don't breathe, so what else moves them stands alone. */
const BREATHLESS = { ...PINNED_FEEL, breath: 0 };

/** Returns how a sleeper is posed, a light one asleep but for what is named of it, as of its last step but for what is named of the moment. */
function posed(
  sleeper: Partial<Sleeper> = {},
  moment: Partial<Moment> = {},
): Pose {
  const pose = createPose();
  poseSleeper(pose, sleeperOf({ x: 4.5, y: 9, ...sleeper }, 0), {
    ...AS_STEPPED,
    feel: BREATHLESS,
    ...moment,
  });
  return pose;
}

/** Returns how a sleeper with an id is posed all through a breath, at each of 60 moments evenly apart. */
function breathed(id: number): readonly Pose[] {
  return Array.from({ length: 60 }, (_, i) =>
    posed({ id }, { playMs: (i / 60) * 2856, feel: PINNED_FEEL }),
  );
}

/** Returns how far a sleeper is turned so many milliseconds after it starts to rock. */
function rockedAt(ms: number): number {
  const steps = Math.ceil(ms / STEP_MS);
  return posed({ rocking: steps }, { share: ms / STEP_MS - steps + 1 })
    .turnDegrees;
}

describe("poseSleeper", () => {
  it("lays a sleeper in its place, wider than it is tall, asleep with its fur at rest", () => {
    expect(posed()).toEqual({
      ...createPose(),
      x: 4.5,
      y: 9,
      wide: 1.04,
      tall: 0.93,
      face: "asleep",
      lift: 0,
    });
  });

  it("lays it between its last place and its place as the flock moves", () => {
    const pose = posed({ lastX: 4, lastY: 10 }, { share: 0.25 });

    expect(pose).toMatchObject({ x: 4.125, y: 9.75 });
  });

  it("hangs a sinker 0.07 of a width under its place", () => {
    expect(posed({ kind: "sinker" }).y).toBeCloseTo(8.93);
  });

  describe("as it breathes", () => {
    it("takes up to 0.02 off its width and adds it to its height, and back, in 2856 ms", () => {
      const poses = breathed(1);
      const wides = poses.map(({ wide }) => wide);

      expect(Math.min(...wides)).toBeCloseTo(1.02, 3);
      expect(Math.max(...wides)).toBeCloseTo(1.06, 3);
      for (const { wide, tall } of poses) expect(wide + tall).toBeCloseTo(1.97);
    });

    it("is as far the other way halfway through a breath, and as it began at its end", () => {
      const [starts = 0, half, ends] = [0, 1428, 2856].map(
        (playMs) => posed({}, { playMs, feel: PINNED_FEEL }).wide - 1.04,
      );

      expect(Math.abs(starts)).toBeGreaterThan(0.002);
      expect(half).toBeCloseTo(-starts, 6);
      expect(ends).toBeCloseTo(starts, 6);
    });

    it("keeps step with no other of the flock", () => {
      const wides = Array.from({ length: 60 }, (_, i) =>
        posed({ id: i + 1 }, { feel: PINNED_FEEL }).wide.toFixed(5),
      );

      expect(new Set(wides).size).toBeGreaterThan(55);
    });
  });

  it("opens one eye and raises its fur once a spark has made it stir", () => {
    expect(posed({ stirring: true })).toMatchObject({
      face: "peeking",
      lift: 0.45,
    });
  });

  describe("as a yawner stretches", () => {
    /** Returns how a yawner is posed, so many steps of its tell's 27 from its yawn. */
    function stretched(yawnIn: number, moment: Partial<Moment> = {}): Pose {
      return posed({ kind: "yawner", stretching: true, yawnIn }, moment);
    }

    it("shuts its eyes tight", () => {
      expect(stretched(27).face).toBe("squeezed");
    });

    it("grows from as it slept to tall and narrow as its yawn goes", () => {
      expect(stretched(27)).toMatchObject({ wide: 1.04, tall: 0.93 });
      expect(stretched(0)).toMatchObject({ wide: 0.95, tall: 1.1 });
    });

    it("grows fast, then slows, seven eighths of the way there by the middle of its tell", () => {
      const { tall } = stretched(13, { share: 0.5 });

      expect(tall).toBeCloseTo(0.93 + 0.875 * 0.17);
    });

    it("stretches all through the tell at a faster pace too", () => {
      const tuning = { ...PINNED_TUNING, pace: 1.5 };

      expect(stretched(18, { tuning }).tall).toBeCloseTo(0.93);
    });

    it("lies as it slept while no yawn is promised", () => {
      const { tall } = posed({ kind: "yawner", stretching: false, yawnIn: 3 });

      expect(tall).toBe(0.93);
    });
  });

  describe("as it rocks before it rolls out", () => {
    it("tips 16 degrees each way, there and back in 312.5 ms", () => {
      const quarters = [0, 1, 2, 3, 4].map((i) => rockedAt(i * 78.125));

      expect(quarters.map((degrees) => Math.round(degrees) + 0)).toEqual([
        0, 16, 0, -16, 0,
      ]);
    });

    it("sleeps on", () => {
      expect(posed({ rocking: 5 }).face).toBe("asleep");
    });
  });

  describe("once the game is over", () => {
    it("settles 0.12 widths into the rug, sagging as it does", () => {
      const half = posed({}, { settled: 0.5 });
      const settled = posed({}, { settled: 1 });

      expect(half.y).toBeCloseTo(8.94);
      expect(half.wide).toBeCloseTo(1.05);
      expect(settled.y).toBeCloseTo(8.88);
      expect(settled.wide).toBeCloseTo(1.06);
      expect(settled.tall).toBeCloseTo(0.9);
    });

    it.each<{ what: string; sleeper: Partial<Sleeper> }>([
      { what: "stirs", sleeper: { stirring: true } },
      { what: "stretches", sleeper: { stretching: true, yawnIn: 5 } },
      { what: "rocks", sleeper: { rocking: 5 } },
      { what: "is struck", sleeper: { staticIn: 3 } },
    ])("sleeps on, whatever it was at: one that $what", ({ sleeper }) => {
      const asleep = posed({}, { settled: 1 });

      const settled = posed(sleeper, { settled: 1 });

      expect(settled).toEqual(asleep);
    });

    it.each<{ what: string; sleeper: Partial<Sleeper> }>([
      { what: "stirs", sleeper: { stirring: true } },
      { what: "is struck", sleeper: { staticIn: 3 } },
    ])(
      "shuts the eyes of one that $what as it starts to settle",
      ({ sleeper }) => {
        const settling = posed(sleeper, { settled: 0.1 });

        expect(settling).toMatchObject({ face: "asleep", lift: 0 });
      },
    );

    it("rocks to rest rather than stopping short", () => {
      const rocking = posed({ rocking: 5 }).turnDegrees;

      const { turnDegrees } = posed({ rocking: 5 }, { settled: 0.75 });

      expect(turnDegrees).toBeCloseTo(rocking / 4);
    });

    it("breathes on", () => {
      const talls = [0, 714, 1428, 2142].map(
        (playMs) => posed({}, { settled: 1, playMs, feel: PINNED_FEEL }).tall,
      );

      expect(Math.max(...talls) - Math.min(...talls)).toBeGreaterThan(0.02);
    });
  });

  describe("as static is on its way to it", () => {
    it("opens its eyes wide with its fur raised, whatever it did before", () => {
      const struck = posed({ staticIn: 8, stirring: true, stretching: true });

      expect(struck).toMatchObject({ face: "woken", lift: 0.7 });
    });

    it("holds its rock and its stretch as they were, since their counts stand still", () => {
      const held = { staticIn: 8, rocking: 5, stretching: true, yawnIn: 9 };

      const starts = posed(held, { share: 0 });
      const ends = posed(held, { share: 1 });

      expect(starts.turnDegrees).not.toBe(0);
      expect(starts).toEqual(ends);
    });
  });
});
