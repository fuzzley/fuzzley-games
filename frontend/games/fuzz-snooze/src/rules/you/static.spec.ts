import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { Field } from "../field/field";
import { stepsIn } from "../stepper";
import { PINNED_TUNING } from "../tuning";
import { fullStatic, isStaticFull, staticShare } from "./static";

/** Returns a field of you alone, with so much static, sliding into no wall for 40 steps either way. */
function fieldWith(steps = 0): Field {
  const field = fieldFrom(["....@...."]);
  field.you.static = steps;
  return field;
}

describe("your static", () => {
  it("builds by a step for each step you slide, either way", () => {
    const field = fieldWith();
    playSteps(field, 20, { way: 1 });

    playSteps(field, 10, { way: -1 });

    expect(field.you.static).toBe(30);
  });

  it("neither builds nor drains while you stay", () => {
    const field = fieldWith(30);

    playSteps(field, stepsIn(5000));

    expect(field.you.static).toBe(30);
  });

  it("doesn't build while you are held against a wall", () => {
    const field = fieldFrom(["........@"]);

    playSteps(field, 10, { way: 1 });

    expect(field.you.static).toBe(0);
  });

  it("doesn't build while you are drowsy", () => {
    const field = fieldWith();
    field.you.drowsy = 20;

    playSteps(field, 20, { way: 1 });

    expect(field.you.static).toBe(0);
  });

  // A full step's slide of 1 width, so the lengths come out exact.
  it.each([
    ["no more than the least share of a full step", 0.25, 0],
    ["more than that", 0.26, 1],
  ])("counts a step you slide %s", (_, widths, built) => {
    const field = fieldFrom(["....@...."], {
      tuning: { slideSpeed: 60, staticSlideShare: 0.25 },
    });

    playSteps(field, 1, { to: field.you.x + widths });

    expect(field.you.static).toBe(built);
  });

  it("is full once it has 12 seconds of sliding, says so once, and builds no more", () => {
    const field = fieldWith(719);

    const events = playSteps(field, 5, { way: 1 });

    expect({ events, static: field.you.static }).toEqual({
      events: [
        expect.objectContaining({
          kind: "ready",
          x: expect.closeTo(4.6, 10) as number,
          y: 0.5,
        }),
      ],
      static: 720,
    });
  });
});

describe("isStaticFull", () => {
  it.each([
    [719, false],
    [720, true],
  ])("says whether %d steps of sliding fill your static", (steps, full) => {
    expect(isStaticFull(fieldWith(steps))).toBe(full);
  });
});

describe("staticShare", () => {
  it.each([
    ["none before you slide", 0, 0],
    ["half", 360, 0.5],
    ["all", 720, 1],
    ["no more than all, however much a tuning has left you", 900, 1],
  ])("says how full your static is: %s", (_, steps, share) => {
    expect(staticShare(fieldWith(steps))).toBe(share);
  });
});

describe("fullStatic", () => {
  it("goes by the numbers it is handed", () => {
    expect(fullStatic({ ...PINNED_TUNING, staticMs: 1000 })).toBe(60);
  });
});
