import { MOST_FRAME_MS, STEP_MS } from "../rules/stepper";
import { STILL } from "../rules/you/steer";
import { builtField } from "../testing/built_field";
import { SnoozePlay } from "./snooze_play";

/** Hears an event and does nothing with it. */
const unheard = (): void => undefined;

describe("SnoozePlay", () => {
  it("steers the field before it steps it", () => {
    const field = builtField({ waiting: true });
    const play = new SnoozePlay(field);

    play.advance(STEP_MS, { ...STILL, way: 1 }, unheard);

    // One that waits is let go by its steering alone, and only then steps.
    expect({ way: field.steer.way, steps: field.steps }).toEqual({
      way: 1,
      steps: 1,
    });
  });

  it("steps the field as often as a frame's time holds a step, 5 times at most", () => {
    const steady = builtField();
    const stalled = builtField();

    new SnoozePlay(steady).advance(2.5 * STEP_MS, STILL, unheard);
    new SnoozePlay(stalled).advance(60_000, STILL, unheard);

    expect([steady.steps, stalled.steps]).toEqual([2, 5]);
  });

  it("counts the time each frame plays, whether or not it makes a step", () => {
    const play = new SnoozePlay(builtField());

    play.advance(STEP_MS / 2, STILL, unheard);
    play.advance(STEP_MS, STILL, unheard);

    expect(play.frame().playMs).toBe(1.5 * STEP_MS);
  });

  it("counts no more of a stalled frame than the field plays of it", () => {
    const play = new SnoozePlay(builtField());

    play.advance(60_000, STILL, unheard);

    expect(play.frame().playMs).toBe(MOST_FRAME_MS);
  });

  it.each([[-16], [Number.NaN]])(
    "counts nothing for a frame of %d milliseconds",
    (deltaMs) => {
      const play = new SnoozePlay(builtField());
      play.advance(16, STILL, unheard);

      play.advance(deltaMs, STILL, unheard);

      expect(play.frame().playMs).toBe(16);
    },
  );

  it("hears an event at the time its frame plays to", () => {
    const field = builtField({ waiting: true });
    const play = new SnoozePlay(field);
    play.advance(16, STILL, unheard);
    field.events.addWake({ x: 4, y: 9 }, "deep", 100, "spark");
    const heardAt: number[] = [];

    play.advance(20, STILL, () => {
      heardAt.push(play.frame().playMs);
    });

    expect(heardAt).toEqual([36]);
  });

  it("goes on counting while the field waits and once it is over", () => {
    const waiting = new SnoozePlay(builtField({ waiting: true }));
    const over = new SnoozePlay(builtField({ over: true }));

    waiting.advance(16, STILL, unheard);
    over.advance(16, STILL, unheard);

    expect([waiting.frame().playMs, over.frame().playMs]).toEqual([16, 16]);
  });
});
