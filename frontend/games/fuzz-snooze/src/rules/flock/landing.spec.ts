import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { Field } from "../field/field";

/** Returns a field of a flock whose lowest sleeper hangs so many rows over the rug, sinking by 0.02 widths a step. */
function sinkingFrom(row: number): Field {
  const sky = Array.from({ length: row - 1 }, () => ".........");
  return fieldFrom(["ss......d", "........s", ...sky, "....@...."], {
    flock: { sinkSpeed: 1.2 },
  });
}

/** Returns where each tumbler, yawn and spark is. */
function placesInTheAir({
  tumblers,
  yawns,
  sparks,
}: Field): readonly (readonly number[])[] {
  return [...tumblers, ...yawns, ...sparks].map(({ x, y }) => [x, y]);
}

describe("a flock that sinks", () => {
  it("is low within 2 widths of landing, and says so once", () => {
    const field = sinkingFrom(3);
    const soon = playSteps(field, 2);

    const later = playSteps(field, 20);

    expect({ soon, later }).toMatchObject({
      soon: [],
      later: [{ kind: "low" }],
    });
  });

  it("ends the game once its lowest sleeper is 1.45 widths up, and says its score", () => {
    const field = sinkingFrom(1);
    field.score = 70;
    playSteps(field, 2);
    const wasOver = field.over;

    const events = playSteps(field, 1);

    expect({ wasOver, over: field.over, events }).toMatchObject({
      wasOver: false,
      over: true,
      events: [{ kind: "over", count: 70 }],
    });
  });

  it("has landed at that very height, not only under it", () => {
    const field = fieldFrom(["....s....", "....@...."], {
      tuning: { landY: 1.5 },
    });

    playSteps(field, 1);

    expect(field.over).toBe(true);
  });

  it("stops everything in the step it lands in", () => {
    const field = fieldFrom(["S..o....d", "........s", "....@...."], {
      flock: { sinkSpeed: 1.2 },
    });
    playSteps(field, 2, { sparks: true });
    const places = placesInTheAir(field);

    playSteps(field, 10, { sparks: true });

    expect({ steps: field.steps, places: placesInTheAir(field) }).toEqual({
      steps: 3,
      places,
    });
  });

  it("lands by whom it has left, not by the rows it had", () => {
    const field = sinkingFrom(1);
    field.flock?.sleepers.pop();

    playSteps(field, 10);

    expect(field.over).toBe(false);
  });
});
