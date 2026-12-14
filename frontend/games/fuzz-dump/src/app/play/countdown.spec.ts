import { COUNT_STEP_MS, type CountStep, ResumeCount } from "./countdown";

/** How long a frame of the board takes, as a spec plays one. */
const FRAME_MS = 16;

/** How many frames a number of the count shows for, the last reaching its step. */
const FRAMES_A_STEP = Math.ceil(COUNT_STEP_MS / FRAME_MS);

/** Hands a count some frames of `FRAME_MS`, and returns each step they brought, in order. */
function playFrames(count: ResumeCount, frames: number): CountStep[] {
  const steps: CountStep[] = [];
  for (let frame = 0; frame < frames; frame++) {
    const step = count.advance(FRAME_MS);
    if (step !== null) steps.push(step);
  }
  return steps;
}

describe("ResumeCount", () => {
  it("starts at 3", () => {
    const count = new ResumeCount();

    count.start();

    expect(count.count()).toBe(3);
  });

  it("counts 2, then 1, then ends, a step apart", () => {
    const count = new ResumeCount();
    count.start();

    const two = {
      steps: playFrames(count, FRAMES_A_STEP),
      count: count.count(),
    };
    const one = {
      steps: playFrames(count, FRAMES_A_STEP),
      count: count.count(),
    };
    const end = {
      steps: playFrames(count, FRAMES_A_STEP),
      count: count.count(),
    };

    expect([two, one, end]).toEqual([
      { steps: ["number"], count: 2 },
      { steps: ["number"], count: 1 },
      { steps: ["done"], count: null },
    ]);
  });

  it("moves on one number for a frame several steps long", () => {
    const count = new ResumeCount();
    count.start();

    const step = count.advance(5 * COUNT_STEP_MS);

    expect({ step, count: count.count() }).toEqual({
      step: "number",
      count: 2,
    });
  });

  it("moves on only as a step's time is reached", () => {
    const count = new ResumeCount();
    count.start();

    const steps = [count.advance(COUNT_STEP_MS - 1), count.advance(1)];

    expect(steps).toEqual([null, "number"]);
  });

  it("shows no number once it has ended", () => {
    const count = new ResumeCount();
    count.start();

    playFrames(count, 3 * FRAMES_A_STEP);

    expect({
      count: count.count(),
      next: count.advance(COUNT_STEP_MS),
    }).toEqual({
      count: null,
      next: null,
    });
  });

  it("brings nothing before it starts", () => {
    const count = new ResumeCount();

    expect({
      count: count.count(),
      step: count.advance(COUNT_STEP_MS),
    }).toEqual({
      count: null,
      step: null,
    });
  });

  it("stops at a pause, showing no number and counting no time", () => {
    const count = new ResumeCount();
    count.start();
    count.advance(COUNT_STEP_MS);

    count.stop();

    expect({
      count: count.count(),
      step: count.advance(COUNT_STEP_MS),
    }).toEqual({
      count: null,
      step: null,
    });
  });

  it("counts from 3 again once started after a pause", () => {
    const count = new ResumeCount();
    count.start();
    count.advance(COUNT_STEP_MS);
    count.advance(COUNT_STEP_MS / 2);
    count.stop();

    count.start();

    expect({
      count: count.count(),
      before: count.advance(COUNT_STEP_MS - 1),
    }).toEqual({ count: 3, before: null });
  });
});
