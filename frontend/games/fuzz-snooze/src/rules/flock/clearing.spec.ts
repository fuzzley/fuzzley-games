import {
  type PictureOptions,
  fieldFrom,
  playSteps,
} from "../../testing/field_picture";
import type { Field } from "../field/field";

/** Returns a pictured field on wave 3, whose flock's last sleeper has just gone. */
function lastGone(rows: readonly string[], options?: PictureOptions): Field {
  const field = fieldFrom(rows, { wave: 3, ...options });
  field.flock?.sleepers.pop();
  return field;
}

describe("a wave", () => {
  it("is cleared once its flock is all gone, for 100 points times the wave", () => {
    const field = lastGone(["....s....", "....@...."]);

    const events = playSteps(field, 1);

    expect({ events, field }).toMatchObject({
      events: [{ kind: "cleared", count: 3 }],
      field: { score: 300, flock: null },
    });
  });

  it("is cleared though its flock was still coming in", () => {
    const field = lastGone(["....s....", ".........", "....@...."], {
      flock: { coming: true },
    });

    playSteps(field, 1);

    expect(field.flock).toBeNull();
  });

  it("isn't cleared while a tumbler is in the air", () => {
    const field = lastGone(["S...s....", "....@...."]);

    playSteps(field, 10);

    expect(field.flock).not.toBeNull();
  });

  it("wakes everyone on the rug as it is cleared, for nothing", () => {
    const field = lastGone(["....s....", "s...@..d."]);

    const events = playSteps(field, 1);

    const forNothing = { kind: "wake", y: 0.5, count: 0, by: null };
    expect({ events: events.slice(1), field }).toMatchObject({
      events: [
        { ...forNothing, x: 0.5, sleeper: "light" },
        { ...forNothing, x: 7.5, sleeper: "deep" },
      ],
      field: { score: 300, rug: [], tally: { woken: 0 } },
    });
  });

  it.each(["normal", "slow"] as const)(
    "is followed by the next 1.6 seconds later, at %s",
    (speed) => {
      const field = lastGone(["....s....", "....@...."], { speed });
      playSteps(field, 1);
      const meanwhile = playSteps(field, 95);

      const events = playSteps(field, 1);

      expect({ meanwhile, events, field }).toMatchObject({
        meanwhile: [],
        events: [{ kind: "wave", count: 4 }],
        field: { wave: 4, flock: { coming: true } },
      });
    },
  );
});
