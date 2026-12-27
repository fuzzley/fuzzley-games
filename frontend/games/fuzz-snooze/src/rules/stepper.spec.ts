import { advanceClock } from "@fz/core/clock";
import { MOST_FRAME_MS, STEP_MS, createFieldClock, stepsIn } from "./stepper";

describe("stepper", () => {
  it("counts 60 steps in a second", () => {
    expect(stepsIn(1000)).toBe(60);
  });

  it("plays no more of a stalled frame than 5 steps, and drops the rest", () => {
    const clock = createFieldClock();

    const steps = advanceClock(clock, 1000);

    expect({ steps, carried: clock.carried }).toEqual({ steps: 5, carried: 0 });
  });

  it("says how much of a frame those 5 steps play", () => {
    expect(MOST_FRAME_MS / STEP_MS).toBe(5);
  });
});
