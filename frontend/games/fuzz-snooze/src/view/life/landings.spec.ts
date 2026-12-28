import { AS_STEPPED } from "../../testing/built_field";
import { tumblerOf } from "../../testing/field_records";
import { LONG_LANDED, Landings, comeOver, isComingOver } from "./landings";
import type { Moment } from "./moment";
import { type Pose, createPose, standAt } from "./pose";

/** Returns the moment so many milliseconds into the play. */
function at(playMs: number): Moment {
  return { ...AS_STEPPED, playMs };
}

/** Returns a fuzzball posed at a place. */
function posedAt(x: number, y: number): Pose {
  const pose = createPose();
  standAt(pose, x, y);
  return pose;
}

/** Has a tumbler drawn at a place at a moment, with so many steps left to fall. */
function follow(
  landings: Landings,
  { id, x, y, left = 1 }: { id: number; x: number; y: number; left?: number },
  playMs: number,
): void {
  const tumbler = tumblerOf({ id, x, y, fallSteps: 90, steps: 90 - left });
  landings.follow(tumbler, posedAt(x, y), at(playMs));
}

describe("Landings", () => {
  it("tells where the one that lies at a place was last drawn as it fell, and when", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 3.9, y: 0.7, left: 2 }, 984);
    follow(landings, { id: 7, x: 4, y: 0.6 }, 1000);

    landings.land(6);

    expect(landings.fallTo(6)).toMatchObject({ at: 1000, x: 4, y: 0.6 });
  });

  it("tells of none it never saw fall, as in a game taken up again", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 4, y: 0.6 }, 1000);
    landings.land(6);

    expect(landings.fallTo(2)).toBe(LONG_LANDED);
  });

  it("takes the one with the least left to fall to have landed, and the next after it", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 2, y: 3, left: 40 }, 1000);
    follow(landings, { id: 8, x: 4, y: 0.6, left: 1 }, 1000);
    follow(landings, { id: 9, x: 5, y: 0.7, left: 2 }, 1000);

    landings.land(6);
    landings.land(7);

    expect([landings.fallTo(6).x, landings.fallTo(7).x]).toEqual([4, 5]);
  });

  it("doesn't take one woken in the air, which is drawn falling no more, to have landed", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 2, y: 0.9, left: 4 }, 900);
    follow(landings, { id: 8, x: 4, y: 0.7, left: 9 }, 1000);

    landings.land(6);

    expect(landings.fallTo(6).x).toBe(4);
  });

  it("tells of the later of two that came to lie at a place one soon after the other", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 4, y: 0.6 }, 1000);
    landings.land(6);
    follow(landings, { id: 8, x: 8, y: 0.6 }, 1100);

    landings.land(6);

    expect(landings.fallTo(6)).toMatchObject({ at: 1100, x: 8 });
  });

  it("forgets one long in its place as the next begins to fall", () => {
    const landings = new Landings();
    follow(landings, { id: 7, x: 4, y: 0.6 }, 1000);
    landings.land(6);

    follow(landings, { id: 8, x: 8, y: 9 }, 2000);

    expect(landings.fallTo(6)).toBe(LONG_LANDED);
  });
});

describe("comeOver", () => {
  it("brings one over in 150 ms from where it was last drawn, fast and then slowing", () => {
    const fall = { at: 1000, x: 4, y: 0.6 };

    const drawn = [1000, 1075, 1150, 4000].map((ms) => {
      const pose = posedAt(6, 0.5);
      comeOver(pose, fall, at(ms));
      return [pose.x, pose.y];
    });

    expect(drawn).toEqual([
      [4, 0.6],
      [expect.closeTo(5.75), expect.closeTo(0.5125)],
      [6, 0.5],
      [6, 0.5],
    ]);
  });

  it("leaves one that has long landed in its place", () => {
    const pose = posedAt(6, 0.47);

    comeOver(pose, LONG_LANDED, at(0));

    expect([pose.x, pose.y]).toEqual([6, 0.47]);
  });
});

describe("isComingOver", () => {
  it("says so until 150 ms after it was last drawn as it fell", () => {
    const fall = { at: 1000, x: 4, y: 0.6 };

    const coming = [1000, 1149, 1150].map((ms) => isComingOver(fall, at(ms)));

    expect(coming).toEqual([true, true, false]);
  });
});
