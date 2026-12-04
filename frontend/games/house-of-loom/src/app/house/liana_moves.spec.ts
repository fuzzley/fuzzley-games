import { type LianaFrame, type LianaMoves, moveLiana } from "./liana_moves";

/** How Liana moves in these specs: a wobble of 10 frames a second, every 6 s, the first 1 s in, and a blink every 4 s for 0.2 s, each wait the same however the random draws. */
const MOVES: LianaMoves = {
  wobble: { fps: 10, everyMs: { least: 6000, most: 6000 }, firstMs: 1000 },
  blink: { everyMs: { least: 4000, most: 4000 }, forMs: 200 },
};

/** How many frames her wobble has. */
const FRAMES = 3;

/** Moves Liana, and returns each frame shown, in turn, and the function that stops her. */
function moving(
  wobbles: boolean,
  moves: LianaMoves = MOVES,
  random: () => number = () => 0.5,
): { readonly shown: LianaFrame[]; readonly stop: () => void } {
  const shown: LianaFrame[] = [];
  const stop = moveLiana(
    moves,
    FRAMES,
    wobbles,
    (frame) => {
      shown.push(frame);
    },
    random,
  );
  return { shown, stop };
}

describe("moveLiana", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows nothing until her first move", () => {
    const { shown } = moving(true);

    vi.advanceTimersByTime(999);

    expect(shown).toEqual([]);
  });

  it("wobbles soon after she begins, each frame in turn, then rests", () => {
    const { shown } = moving(true);

    vi.advanceTimersByTime(1000 + 3 * 100);

    expect(shown).toEqual([0, 1, 2, "rest"]);
  });

  it("blinks now and then, her eyes shut for a moment", () => {
    const { shown } = moving(false);

    vi.advanceTimersByTime(4000 + 200 + 4000 + 200);

    expect(shown).toEqual(["blink", "rest", "blink", "rest"]);
  });

  it("wobbles again after a wait, the next once the last has ended", () => {
    const { shown } = moving(true, {
      ...MOVES,
      blink: { ...MOVES.blink, everyMs: { least: 60_000, most: 60_000 } },
    });

    vi.advanceTimersByTime(1000 + 300 + 6000 + 300);

    expect(shown).toEqual([0, 1, 2, "rest", 0, 1, 2, "rest"]);
  });

  it("never wobbles where she doesn't, as with Less motion", () => {
    const { shown } = moving(false);

    vi.advanceTimersByTime(3999);

    expect(shown).toEqual([]);
  });

  it("lets a blink due while she wobbles wait for the next", () => {
    const { shown } = moving(true, {
      ...MOVES,
      blink: { everyMs: { least: 1100, most: 1100 }, forMs: 50 },
    });

    vi.advanceTimersByTime(1000 + 300);

    expect(shown).toEqual([0, 1, 2, "rest"]);
  });

  it("cuts a blink short with a wobble, which the blink's end leaves be", () => {
    const { shown } = moving(true, {
      ...MOVES,
      blink: { everyMs: { least: 900, most: 900 }, forMs: 150 },
    });

    vi.advanceTimersByTime(1000 + 300);

    expect(shown).toEqual(["blink", 0, 1, 2, "rest"]);
  });

  it("waits a time drawn between the least and the most, a quarter of the way for a quarter drawn", () => {
    const { shown } = moving(
      false,
      { ...MOVES, blink: { everyMs: { least: 1000, most: 3000 }, forMs: 200 } },
      () => 0.25,
    );

    vi.advanceTimersByTime(1500);

    expect(shown).toEqual(["blink"]);
  });

  it("moves no more once stopped", () => {
    const { shown, stop } = moving(true);

    stop();
    vi.advanceTimersByTime(20_000);

    expect(shown).toEqual([]);
  });
});
