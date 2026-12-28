import { PausableTimer } from "./pausable_timer";

/** Returns a timer, and the times it called back, in ms since it was made. */
function newTimer(): { timer: PausableTimer; ended: readonly number[] } {
  const from = performance.now();
  const ended: number[] = [];
  const timer = new PausableTimer(() => {
    ended.push(performance.now() - from);
  });
  return { timer, ended };
}

describe("PausableTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls back once, as the wait ends", () => {
    const { timer, ended } = newTimer();

    timer.start(300);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([300]);
  });

  it("stands still while paused, each time, and then runs out what is left", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    vi.advanceTimersByTime(100);
    timer.setPaused(true);
    vi.advanceTimersByTime(1000);
    timer.setPaused(false);
    vi.advanceTimersByTime(100);
    timer.setPaused(true);
    vi.advanceTimersByTime(1000);

    timer.setPaused(false);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([2300]);
  });

  it("holds a wait started while paused until it is unpaused", () => {
    const { timer, ended } = newTimer();
    timer.setPaused(true);
    timer.start(300);
    vi.advanceTimersByTime(1000);

    timer.setPaused(false);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([1300]);
  });

  it("keeps counting when told again that it isn't paused", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    vi.advanceTimersByTime(100);

    timer.setPaused(false);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([300]);
  });

  it("starts over with a new wait in place of the one under way", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    vi.advanceTimersByTime(200);

    timer.start(300);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([500]);
  });

  it("calls back for no wait that was stopped", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    vi.advanceTimersByTime(100);

    timer.stop();
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([]);
  });

  it("calls back for no wait that was stopped while paused", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    timer.setPaused(true);

    timer.stop();
    timer.setPaused(false);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([]);
  });

  it("calls back for no wait that already ended, once unpaused", () => {
    const { timer, ended } = newTimer();
    timer.start(300);
    vi.advanceTimersByTime(300);
    timer.setPaused(true);

    timer.setPaused(false);
    vi.advanceTimersByTime(1000);

    expect(ended).toEqual([300]);
  });
});
