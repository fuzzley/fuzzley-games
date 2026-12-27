import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { FieldEvent } from "../field/events";
import type { Field } from "../field/field";
import { stepsIn } from "../stepper";
import { landingAt } from "../testing/hazards";

/** What came of a tumbler that landed. */
interface Landing {
  readonly field: Field;
  readonly events: readonly FieldEvent[];
}

/** Has tumblers come down at some places on a pictured rug in one step. */
function landAt(places: readonly number[], rug: string): Landing {
  const sky = Array.from({ length: 4 }, () => ".........");
  const field = fieldFrom(["d........", ...sky, rug]);
  field.tumblers.push(...places.map(landingAt));
  return { field, events: playSteps(field, 1) };
}

describe("a tumbler that comes down", () => {
  it("leaves the air to sleep on, on the rug where it landed", () => {
    const { field, events } = landAt([2.25], "......@..");

    expect({ events, field }).toMatchObject({
      events: [{ kind: "land", x: 2.25, y: 0.5, sleeper: "tumbler" }],
      field: {
        tumblers: [],
        rug: [{ id: 99, kind: "tumbler", x: 2.25, pushed: 0 }],
        tally: { landed: 1 },
      },
    });
  });

  it.each([
    ["beside you, at the left of two as near", 6.5, "......@..", 5.5],
    ["left of a napper", 2.25, "..s...@..", 1.5],
    ["right of a napper", 2.75, "..s...@..", 3.5],
    ["off the left wall", 0.5, "s.....@..", 1.5],
    ["off the right wall", 8.375, "@......s.", 6.375],
    ["over the whole rug", 0.5, "@ssssss.s", 7.5],
  ])("sleeps in the nearest free place: %s", (_, toX, rug, x) => {
    const { field } = landAt([toX], rug);

    expect(field.rug.at(-1)?.x).toBe(x);
  });

  it("lands beside another that came down before it in the same step", () => {
    const { field } = landAt([2.25, 2.25], "......@..");

    expect(field.rug.map(({ x }) => x)).toEqual([2.25, 1.25]);
  });

  it("wakes for nothing where the rug has no room", () => {
    const { field, events } = landAt([8.25], "ssssssss@");

    expect(events.at(-1)).toMatchObject({
      kind: "wake",
      x: 8.25,
      y: 0.5,
      sleeper: "tumbler",
      count: 0,
      by: null,
    });
    expect(field).toMatchObject({ score: 0, tally: { landed: 0, woken: 0 } });
  });

  it.each([
    ["makes you drowsy within 0.82 widths of you", 0.81, stepsIn(1200)],
    ["does nothing to you farther off", -0.83, 0],
  ])("%s", (_, off, drowsy) => {
    const { field } = landAt([4.5 + off], "....@....");

    expect(field.you.drowsy).toBe(drowsy);
  });

  it("says a bump made you drowsy, before it lies down", () => {
    const { events } = landAt([4.5], "....@....");

    expect(events).toMatchObject([
      { kind: "drowsy", x: 4.5, y: 0.5, by: "tumbler" },
      { kind: "land", x: 3.5 },
    ]);
  });
});
