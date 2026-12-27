import {
  type PictureOptions,
  fieldFrom,
  playSteps,
} from "../../testing/field_picture";
import type { Field } from "../field/field";
import type { Sleeper } from "../flock/flock";
import { stepsIn } from "../stepper";
import { closeTo } from "../testing/numbers";

/** A row of the sky with no yawn in it. */
const NO_YAWN = ".........";

/** A row of the sky with a yawn in it, out of everyone's way. */
const A_YAWN = "........o";

/** Returns a field of three yawners 7 widths over your rug, on the wave yawns first come at, each to yawn after some steps or never, with a row of the sky under them. */
function yawnersIn(
  waits: readonly number[],
  options?: PictureOptions,
  under: string = NO_YAWN,
): Field {
  const sky = Array.from({ length: 5 }, () => NO_YAWN);
  const rows = ["..y.y.y..", under, ...sky, "@........"];
  const field = fieldFrom(rows, { wave: 2, ...options });
  waits.forEach((steps, at) => {
    yawnerOf(field, at).yawnIn = steps;
  });
  return field;
}

/** Returns a yawner of a field, counted from the left. */
function yawnerOf(field: Field, at = 0): Sleeper {
  const yawner = field.flock?.sleepers[at];
  if (yawner === undefined) throw new Error("No such yawner.");
  return yawner;
}

/** Returns the kinds of the events of some steps of a field. */
function kindsIn(field: Field, steps: number): readonly string[] {
  return playSteps(field, steps).map(({ kind }) => kind);
}

describe("a yawner", () => {
  it.each([
    ["normal", 27],
    ["slow", 36],
  ] as const)(
    "stretches for the 0.45 seconds before its yawn at %s, as the pace has it",
    (speed, tellSteps) => {
      const field = yawnersIn([100], { speed });
      playSteps(field, 99 - tellSteps);
      const isStretchingBefore = yawnerOf(field).stretching;

      playSteps(field, 1);

      expect([isStretchingBefore, yawnerOf(field).stretching]).toEqual([
        false,
        true,
      ]);
    },
  );

  it("sends a yawn from 0.4 widths under it once it has stretched, and rests", () => {
    const field = yawnersIn([30]);
    playSteps(field, 29);

    const events = playSteps(field, 1);

    expect({
      events,
      yawns: field.yawns,
      yawner: yawnerOf(field),
    }).toMatchObject({
      events: [{ kind: "yawn", x: 2.5, y: 7.5, sleeper: "yawner" }],
      yawns: [{ fromX: 2.5, lastX: 2.5, lastY: 7.1, steps: 1 }],
      yawner: { stretching: false },
    });
  });

  it.each([
    ["4 to 8 seconds on wave 2", 2, "normal", [240, 480]],
    ["2.2 to 4.4 seconds from wave 17", 17, "normal", [132, 264]],
    ["a third more than that on Slow", 2, "slow", [320, 640]],
  ] as const)(
    "waits %s for its next, drawn anew each time",
    (_, wave, speed, [least, most]) => {
      const waits = Array.from({ length: 40 }, (_unused, seed) => {
        const field = yawnersIn([1], { wave, speed, seed });
        yawnerOf(field).stretching = true;
        playSteps(field, 1);
        return yawnerOf(field).yawnIn;
      });

      const spread = (most - least) * 0.1;
      expect(Math.min(...waits)).toBeGreaterThanOrEqual(least);
      expect(Math.min(...waits)).toBeLessThan(least + spread);
      expect(Math.max(...waits)).toBeGreaterThan(most - spread);
      expect(Math.max(...waits)).toBeLessThanOrEqual(most);
    },
  );

  it.each([
    ["up to 2 on wave 3", 3, NO_YAWN, [true, true, false]],
    ["up to 3 on wave 4", 4, NO_YAWN, [true, true, true]],
    ["those in the air counted", 3, A_YAWN, [true, false, false]],
  ])(
    "starts to stretch only where its yawn may go, the first in the flock's order first: %s",
    (_, wave, under, stretching) => {
      const field = yawnersIn([27, 27, 27], { wave }, under);

      playSteps(field, 1);

      const isStretching = field.flock?.sleepers.map((each) => each.stretching);
      expect(isStretching).toEqual(stretching);
    },
  );

  it("waits for its next turn, showing nothing, where its yawn may not go", () => {
    const field = yawnersIn([27]);
    field.you.drowsy = 10;

    playSteps(field, 1);

    const { stretching, yawnIn } = yawnerOf(field);
    expect(stretching).toBe(false);
    expect(yawnIn).toBeGreaterThanOrEqual(stepsIn(4000));
  });

  it("keeps the promise of a stretch, though you turn drowsy", () => {
    const field = yawnersIn([20]);
    yawnerOf(field).stretching = true;
    field.you.drowsy = 60;

    expect(kindsIn(field, 20)).toEqual(["yawn"]);
  });

  it("stays as it is while static is on its way to it", () => {
    const field = yawnersIn([20]);
    Object.assign(yawnerOf(field), { stretching: true, staticIn: 100 });

    playSteps(field, 30);

    expect(yawnerOf(field)).toMatchObject({ stretching: true, yawnIn: 20 });
  });

  it("is the only one that yawns", () => {
    const field = fieldFrom([
      "sdtk.....",
      ".........",
      ".........",
      "........@",
    ]);
    field.flock?.sleepers.forEach((sleeper) => {
      sleeper.yawnIn = 1;
    });

    expect(kindsIn(field, 60)).not.toContain("yawn");
  });

  it("counts down to its yawn from the step after its flock has come in", () => {
    const field = yawnersIn([100], {
      flock: { coming: true },
      tuning: { startY: 7.4 },
    });

    const waits = [1, 2, 3].map(() => {
      playSteps(field, 1);
      return [field.flock?.coming, yawnerOf(field).yawnIn];
    });

    expect(waits).toEqual([
      [true, 100],
      [false, 100],
      [false, 99],
    ]);
  });
});

describe("a yawn", () => {
  /** A yawn in the sky's middle, and you out of its way at the rug's left end. */
  const FALLING = ["....o....", ".........", ".........", "@........"];

  it.each([
    ["2.1 widths a second on wave 2", 2, "normal", 2.1],
    ["2.75 from wave 15", 16, "normal", 2.75],
    ["3/4 of that on Slow", 2, "slow", 2.1 * 0.75],
  ] as const)("drifts down at %s", (_, wave, speed, fallen) => {
    const field = fieldFrom(FALLING, { wave, speed });

    playSteps(field, 60);

    const heights = field.yawns.map(({ y }) => y);
    expect(heights).toEqual(closeTo([3.5 - fallen]));
  });

  it("sways 0.35 widths to each side, there and back in 2.4 seconds", () => {
    const field = fieldFrom(FALLING, { tuning: { yawnSpeed: 0.1 } });

    const places = [36, 36, 36, 36].map((steps) => {
      playSteps(field, steps);
      return field.yawns[0]?.x;
    });

    expect(places).toEqual(closeTo([4.85, 4.5, 4.15, 4.5]));
  });

  it("sinks past you where it misses you, and is gone 0.2 widths up", () => {
    const field = fieldFrom(FALLING);
    playSteps(field, 96);
    const before = field.yawns.length;

    const events = playSteps(field, 1);

    expect({ before, events, yawns: field.yawns }).toEqual({
      before: 1,
      events: [],
      yawns: [],
    });
  });

  it.each([
    ["not before it is 1.1 widths up", 11, 0, 0],
    ["within 0.62 widths of you, once it is", 12, 0.61, stepsIn(1200)],
    ["not farther off than that, all the way down", 40, 0.63, 0],
  ])("makes you drowsy %s", (_, steps, off, drowsy) => {
    const field = fieldFrom(["....o....", "....@...."], {
      wave: 2,
      tuning: { yawnSway: 0.001 },
    });
    field.you.x += off;

    playSteps(field, steps);

    expect(field.you.drowsy).toBe(drowsy);
  });

  it("is gone as it reaches you, and takes your static with it", () => {
    const field = fieldFrom(["....o....", "....@...."]);
    field.you.static = 100;

    const events = playSteps(field, 15);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "drowsy", x: 4.5, y: 0.5, by: "yawn" }],
      field: { yawns: [], you: { static: 0 } },
    });
  });

  it("is gone for nothing where it reaches you wide awake", () => {
    const field = fieldFrom(["....o....", "....@...."]);
    field.you.wide = 60;

    const events = playSteps(field, 15);

    expect({ events, yawns: field.yawns }).toEqual({ events: [], yawns: [] });
  });
});
