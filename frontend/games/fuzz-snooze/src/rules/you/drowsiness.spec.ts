import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { Field } from "../field/field";
import { stepsIn } from "../stepper";
import { turnDrowsy } from "./drowsiness";

/** Returns a field of you alone, with half your static. */
function awake(): Field {
  const field = fieldFrom(["....@...."]);
  field.you.static = 360;
  return field;
}

/** Returns the same field, where a yawn has just made you drowsy. */
function drowsy(): Field {
  const field = awake();
  turnDrowsy(field, "yawn");
  return field;
}

describe("turnDrowsy", () => {
  it("makes you drowsy for 1.2 seconds, your static gone", () => {
    const field = drowsy();

    expect(field).toMatchObject({
      you: { drowsy: stepsIn(1200), wide: 0, static: 0 },
      tally: { drowsy: 1 },
    });
  });

  it("says where, and what by", () => {
    const field = awake();
    const heard: unknown[] = [];
    const { latest } = field.events;

    turnDrowsy(field, "tumbler");

    field.events.forEachSince(latest, ({ kind, x, y, by }) => {
      heard.push({ kind, x, y, by });
    });
    expect(heard).toEqual([{ kind: "drowsy", x: 4.5, y: 0.5, by: "tumbler" }]);
  });

  it("takes only the share of your static it is tuned to, to a whole step", () => {
    const field = fieldFrom(["....@...."], { tuning: { drowsyLoss: 0.25 } });
    field.you.static = 101;

    turnDrowsy(field, "yawn");

    expect(field.you.static).toBe(76);
  });

  it.each(["drowsy", "wide"] as const)(
    "does nothing while you are %s already",
    (state) => {
      const field = awake();
      field.you[state] = 1;

      turnDrowsy(field, "yawn");

      expect(field).toMatchObject({
        you: { [state]: 1, static: 360 },
        tally: { drowsy: 0 },
      });
    },
  );
});

describe("a drowsy spell", () => {
  it("lasts 1.2 seconds, and then says you are wide awake", () => {
    const field = drowsy();
    const before = playSteps(field, stepsIn(1200) - 1);

    const events = playSteps(field, 1);

    expect({ before, events, you: field.you }).toMatchObject({
      before: [],
      events: [{ kind: "wide", x: 4.5, y: 0.5 }],
      you: { drowsy: 0, wide: stepsIn(1500) },
    });
  });

  it("slows you to its last step, and no longer", () => {
    const field = drowsy();
    playSteps(field, stepsIn(1200) - 1);

    playSteps(field, 1, { way: 1 });
    const last = field.you.x;
    playSteps(field, 1, { way: 1 });

    expect([last, field.you.x]).toEqual([
      expect.closeTo(4.55, 10),
      expect.closeTo(4.65, 10),
    ]);
  });

  it("leaves you wide awake for 1.5 seconds, when nothing makes you drowsy", () => {
    const field = drowsy();
    playSteps(field, stepsIn(1200));

    playSteps(field, stepsIn(1500) - 1);
    turnDrowsy(field, "yawn");
    const stillWide = field.you.drowsy;
    playSteps(field, 1);
    turnDrowsy(field, "yawn");

    expect([stillWide, field.you.drowsy]).toEqual([0, stepsIn(1200)]);
  });
});
