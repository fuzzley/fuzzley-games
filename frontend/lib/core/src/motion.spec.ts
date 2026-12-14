import { fadeAlpha } from "./math";
import {
  FLARE_FROM,
  MOST_BLINKS_A_SECOND,
  RING_FROM,
  SWELL,
  type BlinkTiming,
  type Shift,
  blinkShows,
  easeOutBack,
  flareScale,
  isMidBlink,
  ringScale,
  settleAt,
  shakeOf,
  swellScale,
  wobbleAt,
} from "./motion";

/** Shares through a flourish's time, a fiftieth apart, from 0 to 1. */
const THROUGH = Array.from({ length: 51 }, (_, i) => i / 50);

/** How long the specs' shake lasts, in milliseconds. */
const LENGTH_MS = 300;

/** How far the specs' shake moves a thing each way as it starts. */
const MOST = 6;

/** Times through the specs' shake, a millisecond apart. */
const MS = Array.from({ length: LENGTH_MS }, (_, i) => i);

/**
 * Pinned `wobbleAt(done, swings)` outputs at a dozen points across swing
 * counts 1.5 and 2, as `[done, swings, wobble]`.
 */
const WOBBLE_PINS: readonly (readonly [number, number, number])[] = [
  [0, 1.5, 0],
  [0.05, 1.5, 0.34439283834446766],
  [0.1, 1.5, 0.4642668096785102],
  [0.2, 1.5, 0.30933657937936015],
  [0.3, 1.5, 0.05607675231603998],
  [0.45, 1.5, -0.0646840564881792],
  [0.6, 1.5, -0.015800963704471545],
  [0.8, 1.5, 0.005197280856587549],
  [1, 1.5, 0],
  [0.15, 2, 0.41160105188747687],
  [0.4, 2, -0.09432515086769046],
  [0.7, 2, 0.007556354460543688],
];

/**
 * Pinned `settleAt(done, swings)` outputs at a dozen points across swing
 * count 1.25 and two extras (2 and 0.5), as `[done, swings, settle]`.
 */
const SETTLE_PINS: readonly (readonly [number, number, number])[] = [
  [0, 1.25, 0],
  [0.05, 1.25, 0.29824686188631067],
  [0.1, 1.25, 0.5920348766756651],
  [0.2, 1.25, 1],
  [0.3, 1.25, 1.135799792711992],
  [0.4, 1.25, 1.110803158362334],
  [0.5, 1.25, 1.0452038241660153],
  [0.65, 1.25, 0.9892789607055514],
  [0.9, 1.25, 0.99499127351235],
  [1, 1.25, 1],
  [0.25, 2, 1.2528395958047465],
  [0.6, 0.5, 1.0113975255333592],
];

/** Returns the farthest a shake moves a thing, across or up, over some times, as far as `most` each way as it starts and dying away in a straight line. */
function farthest(times: readonly number[], most: number): number {
  const shift: Shift = { x: 0, y: 0 };
  return Math.max(
    ...times.map((ms) => {
      shakeOf(ms, LENGTH_MS, most, fadeAlpha, shift);
      return Math.max(Math.abs(shift.x), Math.abs(shift.y));
    }),
  );
}

describe("easeOutBack", () => {
  it("starts at its start and ends at its end", () => {
    expect([easeOutBack(0), easeOutBack(1)]).toEqual([
      expect.closeTo(0, 9),
      expect.closeTo(1, 9),
    ]);
  });

  it("swings past its end by about a tenth of the way on the way", () => {
    expect(Math.max(...THROUGH.map(easeOutBack))).toBeCloseTo(1.1, 2);
  });
});

describe("swellScale", () => {
  it("swells a thing struck as the blow lands and settles it to its size", () => {
    expect([swellScale(0), swellScale(1)]).toEqual([
      expect.closeTo(1 + SWELL, 9),
      expect.closeTo(1, 9),
    ]);
  });

  it("settles a little under its size first, never swelling further", () => {
    const scales = THROUGH.map(swellScale);

    expect({
      under: Math.min(...scales) < 1,
      further: Math.max(...scales) > 1 + SWELL + 1e-9,
    }).toEqual({ under: true, further: false });
  });
});

describe("flareScale", () => {
  it("grows a look in from small to its size", () => {
    expect([flareScale(0), flareScale(1)]).toEqual([
      expect.closeTo(FLARE_FROM, 9),
      expect.closeTo(1, 9),
    ]);
  });

  it("grows it past its size on the way", () => {
    expect(Math.max(...THROUGH.map(flareScale))).toBeGreaterThan(1);
  });
});

describe("ringScale", () => {
  it("spreads a ring from small to its widest", () => {
    expect([ringScale(0), ringScale(1)]).toEqual([
      expect.closeTo(RING_FROM, 9),
      expect.closeTo(1, 9),
    ]);
  });

  it("spreads it fast first, past halfway at half its time", () => {
    expect(ringScale(0.5)).toBeGreaterThan((RING_FROM + 1) / 2);
  });
});

describe("shakeOf", () => {
  it.each([-1, LENGTH_MS, LENGTH_MS * 3])(
    "rests a thing %i ms after the shake starts",
    (since) => {
      const shift: Shift = { x: 5, y: 5 };

      expect(shakeOf(since, LENGTH_MS, MOST, fadeAlpha, shift)).toEqual({
        x: 0,
        y: 0,
      });
    },
  );

  it("shakes it nearly as far as the most it is handed, and no farther", () => {
    const most = farthest(MS, MOST * 2);

    expect({
      within: most <= MOST * 2,
      near: most > MOST * 2 * 0.8,
    }).toEqual({ within: true, near: true });
  });

  it("shakes it up and down as far as across", () => {
    const shift: Shift = { x: 0, y: 0 };
    const ups = MS.map((ms) =>
      Math.abs(shakeOf(ms, LENGTH_MS, MOST, fadeAlpha, shift).y),
    );

    expect(Math.max(...ups)).toBeGreaterThan(MOST * 0.8);
  });

  it("shakes it less and less as a straight line's fade dies away", () => {
    const third = LENGTH_MS / 3;

    expect(farthest(MS.slice(2 * third), MOST)).toBeLessThan(
      farthest(MS.slice(0, third), MOST) / 2,
    );
  });

  it("shakes it by what the fade it is handed leaves of it, a share through its time", () => {
    const shares: number[] = [];
    const half = (done: number): number => {
      shares.push(done);
      return 0.5;
    };

    const halved = shakeOf(75, LENGTH_MS, MOST, half, { x: 0, y: 0 });
    const whole = shakeOf(75, LENGTH_MS, MOST, () => 1, { x: 0, y: 0 });

    expect({ halved, shares }).toEqual({
      halved: { x: whole.x / 2, y: whole.y / 2 },
      shares: [0.25],
    });
  });

  it("writes into the record it is handed", () => {
    const shift: Shift = { x: 0, y: 0 };

    expect(shakeOf(10, LENGTH_MS, MOST, fadeAlpha, shift)).toBe(shift);
  });
});

describe("wobbleAt", () => {
  it.each(WOBBLE_PINS)(
    "keeps the pinned wobble %d through it, swinging %d times",
    (done, swings, wobble) => {
      expect(wobbleAt(done, swings)).toBeCloseTo(wobble, 12);
    },
  );

  it.each([-0.25, 1.5])(
    "rests at 0 at %d through it, outside its time",
    (done) => {
      expect(wobbleAt(done, 1.5)).toBe(0);
    },
  );
});

describe("settleAt", () => {
  it.each(SETTLE_PINS)(
    "keeps the pinned settle %d through it, swinging %d times",
    (done, swings, settle) => {
      expect(settleAt(done, swings)).toBeCloseTo(settle, 12);
    },
  );

  it.each([
    [0, -1],
    [1, 2],
  ])("stands at %d at %d through it, outside its time", (settled, done) => {
    expect(settleAt(done, 1.25)).toBe(settled);
  });

  it.each([0.25, 0.75, 1.25, 1.75])(
    "reaches 1 at its end without a step, swinging %d times, an odd number of quarters",
    (swings) => {
      expect(settleAt(1 - 1e-9, swings)).toBeCloseTo(1, 6);
    },
  );

  it.each([
    [1, -0.0041],
    [1.5, 0.0041],
  ])(
    "steps onto 1 at its end, swinging %d times, by about 0.004",
    (swings, step) => {
      expect(settleAt(1 - 1e-9, swings) - 1).toBeCloseTo(step, 4);
    },
  );
});

describe("blinkShows", () => {
  it.each([0, 499])(
    "shows a cue blinking over 1000 ms %i ms in, in the first half",
    (elapsed) => {
      expect(blinkShows(elapsed, 1000)).toBe(true);
    },
  );

  it.each([500, 999])("hides it %i ms in, in the second half", (elapsed) => {
    expect(blinkShows(elapsed, 1000)).toBe(false);
  });

  it("blinks it again in each period after the first", () => {
    expect([blinkShows(1000, 1000), blinkShows(2600, 1000)]).toEqual([
      true,
      false,
    ]);
  });

  it("blinks it as often as is safe", () => {
    const period = 1000 / MOST_BLINKS_A_SECOND;

    expect([blinkShows(0, period), blinkShows(period / 2, period)]).toEqual([
      true,
      false,
    ]);
  });

  it.each([300, 0, -1000, Number.NaN])(
    "throws for a period of %d ms, which blinks too often",
    (period) => {
      expect(() => blinkShows(0, period)).toThrow(
        new RangeError(
          `A cue blinks 3 times a second at the most, over a period of 1000 / 3 ms or more, not ${String(period)} ms.`,
        ),
      );
    },
  );
});

describe("isMidBlink", () => {
  /** A blink of 120 ms, from 3 to 8 seconds after the one before. */
  const TIMING: BlinkTiming = {
    blinkMs: 120,
    blinkLeastMs: 3000,
    blinkMostMs: 8000,
  };

  /** How long the specs watch a thing for, a minute and more. */
  const WATCH_MS = 90_000;

  /** Returns each moment, to the millisecond, a thing with an id starts a blink while it is watched for a time. */
  function blinksOf(
    id: number,
    timing = TIMING,
    watchMs = WATCH_MS,
  ): readonly number[] {
    const starts: number[] = [];
    for (let ms = 0; ms < watchMs; ms++) {
      if (isMidBlink(id, ms, timing) && !isMidBlink(id, ms - 1, timing)) {
        starts.push(ms);
      }
    }
    return starts;
  }

  /** Returns the time between the starts of each two blinks in turn, of each of some things. */
  function gapsOf(ids: readonly number[]): readonly number[] {
    return ids.flatMap((id) => {
      const starts = blinksOf(id);
      return starts.slice(1).map((ms, index) => ms - (starts[index] ?? 0));
    });
  }

  const gaps = gapsOf([1, 2, 3, 40, 41]);

  it("blinks a thing again from the least to the most time after its last blink", () => {
    expect({
      least: Math.min(...gaps) > TIMING.blinkLeastMs,
      most: Math.max(...gaps) < TIMING.blinkMostMs,
    }).toEqual({ least: true, most: true });
  });

  it("spreads its blinks over that time, some sooner than a second over the least and some later than a second under the most", () => {
    expect({
      soon: gaps.some((gap) => gap < TIMING.blinkLeastMs + 1000),
      late: gaps.some((gap) => gap > TIMING.blinkMostMs - 1000),
    }).toEqual({ soon: true, late: true });
  });

  it("keeps a blink for its time", () => {
    const [start = 0] = blinksOf(1);

    expect([
      isMidBlink(1, start + TIMING.blinkMs - 1, TIMING),
      isMidBlink(1, start + TIMING.blinkMs, TIMING),
    ]).toEqual([true, false]);
  });

  it("keeps a blink past the start of the thing's next stretch of time, where its blinks lie closer than a blink lasts", () => {
    const close: BlinkTiming = {
      ...TIMING,
      blinkLeastMs: 50,
      blinkMostMs: 150,
    };
    const [start = 0] = blinksOf(1, close);

    const through = Array.from({ length: close.blinkMs }, (_, ms) =>
      isMidBlink(1, start + ms, close),
    );

    expect(new Set(through)).toEqual(new Set([true]));
  });

  it("keeps each blink shut for its whole time, where a blink may run on into the stretch after next", () => {
    const long: BlinkTiming = {
      blinkMs: 300,
      blinkLeastMs: 0,
      blinkMostMs: 400,
    };
    const starts = blinksOf(1, long, 20_000);

    const through = starts.flatMap((start) =>
      Array.from({ length: long.blinkMs }, (_, ms) =>
        isMidBlink(1, start + ms, long),
      ),
    );

    expect(new Set(through)).toEqual(new Set([true]));
  });

  it("blinks two things at moments of their own", () => {
    expect(blinksOf(1)).not.toEqual(blinksOf(2));
  });

  it("blinks a thing whose least is past its most as it would with the two swapped", () => {
    const swapped: BlinkTiming = {
      ...TIMING,
      blinkLeastMs: TIMING.blinkMostMs,
      blinkMostMs: TIMING.blinkLeastMs,
    };

    expect(blinksOf(1, swapped)).toEqual(blinksOf(1));
  });

  it.each([
    [1, [2552, 9988, 14687, 20006, 26608]],
    [2, [4668, 10177, 15932, 21562, 27014]],
  ])(
    "blinks thing %i at the moments its id has always chosen, in its first 30 s",
    (id, starts) => {
      expect(blinksOf(id, TIMING, 30_000)).toEqual(starts);
    },
  );
});
