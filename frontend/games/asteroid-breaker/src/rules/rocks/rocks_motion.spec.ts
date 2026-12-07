import { speedOf } from "../../testing/field_picture";
import { outside } from "../../testing/numbers";
import { TURN } from "../angles";
import { ROCK_KINDS } from "../catalog/rocks";
import { stepsIn } from "../stepper";
import {
  FAIR_COURSE_MS,
  LAST_FEW_LEAN,
  LAST_FEW_NEAR,
  ROCK_RADIUS,
  ROCK_SPEED,
  STEP_S,
} from "../tuning";
import { hitRock, stepRocks } from "./rocks";
import {
  type FieldOptions,
  SEEDS,
  type SpecField,
  lay,
  rockField,
  stepFor,
} from "./testing/rock_field";

/** The lodestone's pull toward the ship. */
const PULL = ROCK_KINDS.lodestone.traits[0].pull;

/** Returns where a drawn rock is and how it flies after a second of its own time at a pace. */
function driftedAt(pace: number): number[] {
  const field = rockField({ ship: { x: 40, y: 30 } });
  const rock = lay(field, "lodestone", "large", 20, 20, 2);
  stepFor(field, 120 / pace, pace);
  return [rock.x, rock.y, rock.vx, rock.vy];
}

describe("stepRocks", () => {
  it("flies each whole rock along its velocity", () => {
    const field = rockField();
    const rock = lay(field, "stone", "large", 20, 10, 0.5);
    const { vx, vy } = rock;

    stepFor(field, 120);

    expect([rock.x, rock.y]).toEqual([
      expect.closeTo(20 + vx),
      expect.closeTo(10 + vy),
    ]);
  });

  it("scales a rock's flight and turn by the pace", () => {
    const field = rockField();
    const rock = lay(field, "stone", "large", 20, 10, 0.5);
    const { vx, vy, angle, spin } = rock;

    stepFor(field, 120, 0.5);

    expect([rock.x, rock.y, rock.angle]).toEqual([
      expect.closeTo(20 + vx / 2),
      expect.closeTo(10 + vy / 2),
      expect.closeTo((angle + spin / 2 + TURN) % TURN),
    ]);
  });

  it("keeps where a rock was a step ago", () => {
    const field = rockField();
    const rock = lay(field, "stone", "large", 20, 10, 0.5);
    stepFor(field, 5);
    const { x, y } = rock;

    stepFor(field, 1);

    expect([rock.lastX, rock.lastY]).toEqual([x, y]);
  });

  it.each([
    ["the right", 71.99, 20, 0, -72, 0],
    ["the left", 0.01, 20, Math.PI, 72, 0],
    ["the bottom", 36, 39.99, Math.PI / 2, 0, -40],
    ["the top", 36, 0.01, -Math.PI / 2, 0, 40],
  ])("wraps a rock across %s edge", (_, x, y, heading, shiftX, shiftY) => {
    const field = rockField();
    const rock = lay(field, "stone", "small", x, y, heading);

    stepFor(field, 1);

    expect([rock.x, rock.y]).toEqual([
      expect.closeTo(x + rock.vx * STEP_S + shiftX),
      expect.closeTo(y + rock.vy * STEP_S + shiftY),
    ]);
  });

  it("turns a rock by its spin, kept within a turn", () => {
    const angles = SEEDS.map((seed) => {
      const field = rockField({ seed });
      const rock = lay(field, "stone", "large");
      stepFor(field, 600);
      return rock.angle;
    });

    expect(outside(angles, { least: 0, most: TURN })).toEqual([]);
  });

  it("leaves a broken rock waiting to go off where it broke", () => {
    const field = rockField();
    const rock = lay(field, "volatile", "large", 20, 10, 0.5);
    hitRock(field, rock, 1, 0);

    stepFor(field, 3);

    expect([rock.x, rock.y]).toEqual([20, 10]);
  });
});

describe("a rock that is drawn", () => {
  it("speeds toward the ship by its pull each second", () => {
    const field = rockField({ ship: { x: 40, y: 20 } });
    const rock = lay(field, "lodestone", "large", 20, 20, Math.PI);
    const { vx } = rock;

    stepFor(field, 120);

    expect([rock.vx, rock.vy]).toEqual([
      expect.closeTo(vx + PULL),
      expect.closeTo(0),
    ]);
  });

  it.each([
    ["x", { x: 2, y: 20 }, Math.PI / 2, { x: 70, y: 20 }, [-1, 0]],
    ["y", { x: 36, y: 2 }, 0, { x: 36, y: 38 }, [0, -1]],
  ])(
    "speeds toward the ship the shortest way along %s, across the wrap",
    (_, from, heading, ship, [wayX = 0, wayY = 0]) => {
      const field = rockField({ ship });
      const rock = lay(field, "lodestone", "large", from.x, from.y, heading);
      const { vx, vy } = rock;

      stepFor(field, 1);

      expect([rock.vx - vx, rock.vy - vy]).toEqual([
        expect.closeTo(wayX * PULL * STEP_S),
        expect.closeTo(wayY * PULL * STEP_S),
      ]);
    },
  );

  it("turns toward the ship at its size's most speed, times its kind's, and no faster", () => {
    const top = ROCK_SPEED.large.most * ROCK_KINDS.lodestone.speed;
    const field = rockField({ ship: { x: 36, y: 20 } });
    const rock = lay(field, "lodestone", "large", 0, 20, Math.PI / 2);
    rock.vx = 0;
    rock.vy = top;
    const speeds: number[] = [];

    for (let step = 0; step < 600; step++) {
      stepFor(field, 1);
      speeds.push(speedOf(rock));
    }

    expect([Math.min(...speeds), Math.max(...speeds), rock.vx > 0]).toEqual([
      expect.closeTo(top, 6),
      expect.closeTo(top, 6),
      true,
    ]);
  });

  it("speeds toward the ship past its most speed, to that at the field's rocks' speed and no faster", () => {
    const most = ROCK_SPEED.large.most * ROCK_KINDS.lodestone.speed;
    const field = rockField({ ship: { x: 36, y: 20 }, rockSpeed: 1.25 });
    const rock = lay(field, "lodestone", "large", 0, 20, Math.PI / 2);
    rock.vx = 0;
    rock.vy = most;
    const speeds: number[] = [];

    for (let step = 0; step < 600; step++) {
      stepFor(field, 1);
      speeds.push(speedOf(rock));
    }

    expect(Math.max(...speeds)).toBeCloseTo(most * 1.25, 6);
  });

  it("turns a rock already past its most speed without slowing it", () => {
    const top = ROCK_SPEED.large.most * ROCK_KINDS.lodestone.speed;
    const field = rockField({ ship: { x: 36, y: 20 } });
    const rock = lay(field, "lodestone", "large", 0, 20, Math.PI / 2);
    rock.vx = 0;
    rock.vy = top + 1;

    stepFor(field, 1);

    expect([speedOf(rock), rock.vx > 0]).toEqual([
      expect.closeTo(top + 1, 6),
      true,
    ]);
  });

  it("pulls by the field's pace, so its course is the same at any pace", () => {
    const atFull = driftedAt(1);

    const atHalf = driftedAt(0.5);

    expect(atHalf).toEqual(
      atFull.map((value): unknown => expect.closeTo(value, 2)),
    );
  });

  it("keeps its course while there is no ship", () => {
    const field = rockField();
    const rock = lay(field, "lodestone", "large", 20, 20, 1);
    const { vx, vy } = rock;

    stepFor(field, 120);

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });

  it("keeps its course on the ship's own place", () => {
    const field = rockField({ ship: { x: 20, y: 20 } });
    const rock = lay(field, "lodestone", "large", 20, 20, 1);
    const { vx, vy } = rock;

    stepRocks(field);

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });

  it("leaves a rock that isn't drawn on its course", () => {
    const field = rockField({ ship: { x: 40, y: 20 } });
    const rock = lay(field, "stone", "large", 20, 20, 1);
    const { vx, vy } = rock;

    stepFor(field, 120);

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });
});

describe("a wave's last few rocks", () => {
  /**
   * Returns a field whose wave has held more rocks than its last few, and
   * has flown its first rocks' fair courses, the next step past them.
   */
  function pastItsStart(options: FieldOptions = {}): SpecField {
    const field = rockField({ ship: { x: 40, y: 20 }, ...options });
    field.hadMore = true;
    field.steps = stepsIn(FAIR_COURSE_MS);
    return field;
  }

  /** The share of the gap to its course straight at the ship a leaning rock closes in a step. */
  const CLOSES = LAST_FEW_LEAN * STEP_S;

  it("lean toward the ship, each step closing a share of the gap to their size's most speed straight at it", () => {
    const most = ROCK_SPEED.large.most;
    const field = pastItsStart();
    const rock = lay(field, "stone", "large", 20, 20, Math.PI / 2);
    const { vy } = rock;

    stepFor(field, 1);

    expect([rock.vx, rock.vy]).toEqual([
      expect.closeTo(most * CLOSES),
      expect.closeTo(vy * (1 - CLOSES)),
    ]);
  });

  it("lean toward the ship the shortest way, across the wrap", () => {
    const most = ROCK_SPEED.large.most;
    const field = pastItsStart({ ship: { x: 60, y: 20 } });
    const rock = lay(field, "stone", "large", 2, 20, Math.PI / 2);

    stepFor(field, 1);

    expect(rock.vx).toBeCloseTo(-most * CLOSES);
  });

  it("come in at the ship, their drift across the way to it dying away", () => {
    const field = pastItsStart();
    const rock = lay(field, "stone", "large", 20, 20, Math.PI / 2);
    const nearest: number[] = [];

    for (let step = 0; step < stepsIn(8000); step++) {
      stepFor(field, 1);
      nearest.push(Math.hypot(rock.x - 40, rock.y - 20));
    }

    expect(Math.min(...nearest)).toBeLessThan(ROCK_RADIUS.large);
  });

  it("speed toward the ship up to their size's most speed, times their kind's and the field's rocks', and no faster", () => {
    const most = ROCK_SPEED.small.most * ROCK_KINDS.ice.speed * 1.25;
    const field = pastItsStart({ rockSpeed: 1.25 });
    const rock = lay(field, "ice", "small", 0, 20, Math.PI / 2);
    rock.vx = 0;
    rock.vy = most / 2;
    const speeds: number[] = [];

    for (let step = 0; step < 600; step++) {
      stepFor(field, 1);
      speeds.push(speedOf(rock));
    }

    expect({
      most: Math.max(...speeds) <= most,
      near: Math.max(...speeds) > most * 0.9,
    }).toEqual({ most: true, near: true });
  });

  it("lean by the field's pace, so a course is the same at any pace", () => {
    const leanedAt = (pace: number): number[] => {
      const field = pastItsStart();
      const rock = lay(field, "stone", "large", 20, 20, 2);
      stepFor(field, 120 / pace, pace);
      return [rock.x, rock.y, rock.vx, rock.vy];
    };

    const [atFull, atHalf] = [leanedAt(1), leanedAt(0.5)];

    expect(atHalf).toEqual(
      atFull.map((value): unknown => expect.closeTo(value, 1)),
    );
  });

  it("lean a drawn rock among them, which its own pull speeds too", () => {
    const most = ROCK_SPEED.medium.most * ROCK_KINDS.lodestone.speed;
    const field = pastItsStart();
    const rock = lay(field, "lodestone", "medium", 20, 20, Math.PI);
    const { vx } = rock;

    stepFor(field, 1);

    expect(rock.vx).toBeCloseTo(vx + (most - vx) * CLOSES + PULL * STEP_S);
  });

  it("fly as they start through the wave's first seconds, as its layout judged them", () => {
    const field = pastItsStart();
    field.steps = 0;
    const rock = lay(field, "stone", "large", 20, 20, Math.PI / 2);
    const { vx, vy } = rock;

    stepFor(field, stepsIn(FAIR_COURSE_MS));

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });

  it("don't lean while their wave has held no more than its last few", () => {
    const field = pastItsStart();
    field.hadMore = false;
    const rock = lay(field, "stone", "large", 20, 20, Math.PI);
    const { vx, vy } = rock;

    stepFor(field, 120);

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });

  it("lean once their wave has held more than its last few", () => {
    const field = pastItsStart({ lastFew: 1 });
    field.hadMore = false;
    const [rock, other] = [
      lay(field, "stone", "large", 20, 20, Math.PI / 2),
      lay(field, "stone", "large", 60, 30, 1),
    ];
    stepFor(field, 1);
    other.live = false;
    const { vx } = rock;

    stepFor(field, 1);

    expect([field.hadMore, rock.vx]).toEqual([
      true,
      expect.closeTo(vx + (ROCK_SPEED.large.most - vx) * CLOSES),
    ]);
  });

  it("don't lean while more than the last few are whole", () => {
    const field = pastItsStart({ lastFew: 1 });
    const rocks = [
      lay(field, "stone", "large", 20, 20, Math.PI),
      lay(field, "stone", "large", 60, 30, 1),
    ];
    const was = rocks.map((rock) => [rock.vx, rock.vy]);

    stepFor(field, 120);

    expect(rocks.map((rock) => [rock.vx, rock.vy])).toEqual(was);
  });

  it("keep their courses while there is no ship", () => {
    const field = pastItsStart({ ship: null });
    const rock = lay(field, "stone", "large", 20, 20, 1);
    const { vx, vy } = rock;

    stepFor(field, 120);

    expect([rock.vx, rock.vy]).toEqual([vx, vy]);
  });

  it("fly on as they fly once they come near the ship, so the pilot can dodge them", () => {
    const field = pastItsStart();
    const rocks = [
      lay(field, "stone", "large", 40 - LAST_FEW_NEAR, 20, 1),
      lay(field, "stone", "large", 40, 20, 1),
    ];
    const was = rocks.map((rock) => [rock.vx, rock.vy]);

    stepFor(field, 1);

    expect(rocks.map((rock) => [rock.vx, rock.vy])).toEqual(was);
  });
});
