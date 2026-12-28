import { playSteps } from "../../testing/field_picture";
import { stepsIn } from "../stepper";
import { landingAt, yawnLowAt } from "../testing/hazards";
import { PINNED_TUNING } from "../tuning";
import { STILL } from "../you/steer";
import { type Field, holdField, layOut, steerField, stepField } from "./field";
import type { Moving } from "./moving";
import { SKY_WIDTH } from "./sky";

/** A place partway through a step: a tenth of a width from the last. */
const MOVED: Moving = { x: 4, y: 6, lastX: 3.9, lastY: 6.1 };

/** Where {@link MOVED} is once nothing lies between its last place and its place. */
const AT_REST: Moving = { x: 4, y: 6, lastX: 4, lastY: 6 };

/** Returns a new game's field at Normal, waiting for the player. */
function newField(): Field {
  return layOut(7, "normal", PINNED_TUNING);
}

/** Returns a new game's field at Normal, once the player has asked for something. */
function fieldInPlay(): Field {
  const field = newField();
  field.waiting = false;
  return field;
}

describe("layOut", () => {
  it("lays out a game that waits, with you in the middle of the rug", () => {
    const { waiting, you } = newField();

    expect({ waiting, x: you.x, lastX: you.lastX }).toEqual({
      waiting: true,
      x: SKY_WIDTH / 2,
      lastX: SKY_WIDTH / 2,
    });
  });

  it("plays by the numbers it is handed, at the speed's pace", () => {
    const field = layOut(7, "slow", { ...PINNED_TUNING, slideSpeed: 5 });

    expect(field.tuning).toEqual({
      ...PINNED_TUNING,
      slideSpeed: 5,
      pace: 0.75,
    });
  });

  it("lays the flock out about the middle of the sky, as many to each side", () => {
    const { flock } = newField();
    const offs = (flock?.sleepers ?? []).map(({ x }) => x - SKY_WIDTH / 2);

    expect({
      least: Math.min(...offs),
      most: Math.max(...offs),
      sum: offs.reduce((sum, off) => sum + off, 0),
    }).toEqual({ least: -3, most: 3, sum: 0 });
  });

  it("numbers the sleepers from 1, and the next to come one past them", () => {
    const { flock, nextId } = newField();

    const ids = (flock?.sleepers ?? []).map(({ id }) => id);

    expect([...ids, nextId]).toEqual(
      Array.from({ length: ids.length + 1 }, (_, index) => index + 1),
    );
  });
});

describe("steerField", () => {
  it("takes the frame's steering in, in place of the last frame's", () => {
    const field = newField();
    steerField(field, { ...STILL, way: 1, sparks: true });

    steerField(field, { ...STILL, to: 3 });

    expect(field.steer).toEqual({ ...STILL, to: 3 });
  });

  it("keeps a jolt asked for in a frame of no step", () => {
    const field = fieldInPlay();
    steerField(field, { ...STILL, jolt: true });

    steerField(field, STILL);

    expect(field.joltAsked).toBe(true);
  });

  it("keeps sparks asked for in a frame of no step", () => {
    const field = fieldInPlay();
    steerField(field, { ...STILL, sparks: true });
    steerField(field, STILL);

    stepField(field);

    expect(field.sparks).toHaveLength(1);
  });

  it("ends the wait once the player asks for something", () => {
    const field = newField();

    steerField(field, { ...STILL, way: -1 });

    expect(field.waiting).toBe(false);
  });

  it("goes on waiting while sparks only fly by themselves", () => {
    const field = newField();

    steerField(field, { ...STILL, alwaysSpark: true });

    expect(field.waiting).toBe(true);
  });
});

describe("stepField", () => {
  it("counts a step, and takes the jolt asked for", () => {
    const field = fieldInPlay();
    field.joltAsked = true;

    stepField(field);

    expect({ steps: field.steps, joltAsked: field.joltAsked }).toEqual({
      steps: 1,
      joltAsked: false,
    });
  });

  it("takes the sparks asked for in one step alone", () => {
    const field = fieldInPlay();
    playSteps(field, 1, { sparks: true });
    field.sparks.length = 0;

    playSteps(field, stepsIn(PINNED_TUNING.sparkEveryMs));

    expect(field.sparks).toEqual([]);
  });

  it.each(["waiting", "over"] as const)(
    "counts nothing while the field is %s",
    (stopped) => {
      const field = fieldInPlay();
      field[stopped] = true;

      stepField(field);

      expect(field.steps).toBe(0);
    },
  );

  it("lands a tumbler before a yawn drifts, where both reach you", () => {
    const field = fieldInPlay();
    field.tumblers.push(landingAt(field.you.x));
    field.yawns.push(yawnLowAt(field.you.x));

    const events = playSteps(field, 1);

    expect(events[0]).toMatchObject({ kind: "drowsy", by: "tumbler" });
  });

  it("drifts a yawn onto you before your spark climbs to pop it", () => {
    const field = fieldInPlay();
    field.yawns.push(yawnLowAt(field.you.x));

    const events = playSteps(field, 1, { sparks: true });

    expect(events.map(({ kind }) => kind)).toEqual(["spark", "drowsy"]);
  });
});

describe("stepField once the game is over", () => {
  it("leaves nothing between your last place and your place", () => {
    const field = fieldInPlay();
    field.over = true;
    Object.assign(field.you, { x: 4, lastX: 3.9 });

    stepField(field);

    expect(field.you.lastX).toBe(4);
  });
});

describe("holdField", () => {
  it("waits for the player again, sparks and a jolt asked for before forgotten", () => {
    const field = fieldInPlay();
    field.sparksAsked = true;
    field.joltAsked = true;

    holdField(field);

    const { waiting, sparksAsked, joltAsked } = field;
    expect({ waiting, sparksAsked, joltAsked }).toEqual({
      waiting: true,
      sparksAsked: false,
      joltAsked: false,
    });
  });

  it("leaves nothing between any thing's last place and its place", () => {
    const field = fieldInPlay();
    Object.assign(field.you, { x: 4, lastX: 3.9 });
    field.flock?.sleepers.forEach((sleeper) => Object.assign(sleeper, MOVED));
    field.sparks.push({ ...MOVED });
    field.yawns.push({ ...MOVED, fromX: 4, steps: 3 });
    field.tumblers.push({
      ...MOVED,
      id: 1,
      kind: "tumbler",
      fromX: 3,
      fromY: 9,
      toX: 5,
      fallSteps: 60,
      steps: 20,
      side: 1,
    });

    holdField(field);

    const { you, flock, sparks, yawns, tumblers } = field;
    const things = [
      ...(flock?.sleepers ?? []),
      ...sparks,
      ...yawns,
      ...tumblers,
    ].map(({ x, y, lastX, lastY }) => ({ x, y, lastX, lastY }));
    expect(you.lastX).toBe(4);
    expect(things).toEqual(things.map(() => AT_REST));
  });
});
