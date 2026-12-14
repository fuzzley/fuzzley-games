import { SR, type Signal, amplitudeAt, energyShares, osc } from "@fz/dev/synth";
import {
  envelope,
  glideThrough,
  hann,
  mixAtLeast,
  onePole,
  ramp,
  room,
  tremolo,
} from "./voices.mjs";

/** Returns a signal's value at a time, in seconds. */
function at(x: Signal, t: number): number {
  return x[Math.round(t * SR)] ?? Number.NaN;
}

/** Returns an amplitude in dB. */
function decibels(amplitude: number): number {
  return 20 * Math.log10(amplitude);
}

/** Returns the level of a stretch of a signal, from one time to another in seconds, in dB. */
function levelOf(x: Signal, from: number, to: number): number {
  const part = x.subarray(Math.round(from * SR), Math.round(to * SR));
  let energy = 0;
  for (const v of part) energy += v * v;
  return 10 * Math.log10(energy / part.length);
}

/** A second of a steady level of 1. */
const STEADY = new Float64Array(SR).fill(1);

describe("envelope", () => {
  it("rises on a quarter sine squared, slow from silence, holds, then falls 60 dB over its decay", () => {
    const x = envelope(1, { attack: 0.1, hold: 0.1, decay: 0.3 });

    expect({
      aQuarterUp: at(x, 0.025),
      halfwayUp: at(x, 0.05),
      held: at(x, 0.15),
      oneDecayOn: at(x, 0.5),
    }).toEqual({
      aQuarterUp: expect.closeTo(Math.sin(Math.PI / 8) ** 2, 2) as unknown,
      halfwayUp: expect.closeTo(0.5, 6) as unknown,
      held: 1,
      oneDecayOn: expect.closeTo(0.001, 6) as unknown,
    });
  });

  it("starts and ends at exactly zero, fading to it over its release on a quarter cosine squared, and holds at full level where it has no decay", () => {
    const x = envelope(0.5, { attack: 0.01, release: 0.1 });

    expect({
      first: x[0],
      held: at(x, 0.3),
      aQuarterDown: at(x, 0.425),
      halfwayDown: at(x, 0.45),
      last: x.at(-1),
    }).toEqual({
      first: 0,
      held: 1,
      aQuarterDown: expect.closeTo(Math.cos(Math.PI / 8) ** 2, 2) as unknown,
      halfwayDown: expect.closeTo(0.5, 2) as unknown,
      last: 0,
    });
  });
});

describe("glideThrough", () => {
  /** Three points, the first a little way in. */
  const POINTS = [
    [0.01, 200],
    [0.03, 800],
    [0.05, 400],
  ] as const;

  it("holds the first point's pitch before it, passes each point at its time, moving evenly in pitch between two, and holds the last's after", () => {
    const x = glideThrough(0.07, POINTS, "linear");

    expect([0, 0.02, 0.03, 0.04, 0.06].map((t) => at(x, t))).toEqual([
      200,
      expect.closeTo(400, 6),
      800,
      expect.closeTo(800 / Math.SQRT2, 6),
      400,
    ]);
  });

  it.each([
    ["linear", 0.25],
    ["smooth", 0.15625],
    ["in", 0.0625],
    ["out", 0.4375],
  ] as const)(
    "eases each stretch as %s asks: a quarter through the time, the share %d of the way through the pitch",
    (ease, share) => {
      const x = glideThrough(0.07, POINTS, ease);

      expect(Math.log2(at(x, 0.015) / 200) / 2).toBeCloseTo(share, 2);
    },
  );

  it("moves smoothly unless told how", () => {
    expect(glideThrough(0.07, POINTS)).toEqual(
      glideThrough(0.07, POINTS, "smooth"),
    );
  });
});

describe("ramp", () => {
  it("moves about 63% of its way in its time, and as much of what is left in as long again", () => {
    const x = ramp(0.3, 4, 1, 0.1);

    expect([at(x, 0), at(x, 0.1), at(x, 0.2)]).toEqual([
      4,
      expect.closeTo(1 + 3 / Math.E, 6),
      expect.closeTo(1 + 3 / Math.E ** 2, 6),
    ]);
  });
});

describe("hann", () => {
  it("rises from zero to one in its middle and falls back to zero at its end", () => {
    const x = hann(0.01);

    expect({
      first: x[0],
      middle: x[Math.floor(x.length / 2)],
      last: x.at(-1),
    }).toEqual({
      first: 0,
      middle: expect.closeTo(1, 4) as unknown,
      last: expect.closeTo(0, 12) as unknown,
    });
  });
});

describe("onePole", () => {
  it("passes a tone well under its cutoff, loses 3 dB at it, and about 12 dB two octaves over it, falling 6 dB an octave", () => {
    const heard = (hz: number): number =>
      decibels(amplitudeAt(onePole(osc("sine", hz, 0.5), 1000), hz));

    expect([heard(100), heard(1000), heard(4000)]).toEqual([
      expect.closeTo(0, 1),
      expect.closeTo(-3, 1),
      expect.closeTo(-12.2, 1),
    ]);
  });
});

describe("tremolo", () => {
  it("leaves a sound at full level where its wave tops, and dips it by its depth half a wave on", () => {
    const x = tremolo(STEADY, 10, 0.6);

    expect([at(x, 0), at(x, 0.05), at(x, 0.1)]).toEqual([
      expect.closeTo(1, 6),
      expect.closeTo(0.4, 6),
      expect.closeTo(1, 6),
    ]);
  });

  it("starts its wave at its phase, in turns", () => {
    const x = tremolo(STEADY, 10, 0.6, 0.5);

    expect(at(x, 0)).toBeCloseTo(0.4, 6);
  });
});

describe("mixAtLeast", () => {
  it("lays each layer from its start at its level, as long as a time at least", () => {
    const x = mixAtLeast(0.1, [
      new Float64Array(10).fill(1),
      { x: new Float64Array(10).fill(1), at: 5 / SR, gain: 0.5 },
    ]);

    expect({
      length: x.length,
      firstFive: [...x.subarray(0, 5)],
      both: x[7],
      afterBoth: x[15],
    }).toEqual({
      length: 0.1 * SR,
      firstFive: [1, 1, 1, 1, 1],
      both: 1.5,
      afterBoth: 0,
    });
  });

  it("lasts as long as its last layer, where that runs past the time", () => {
    const x = mixAtLeast(0.001, [{ x: new Float64Array(100), at: 0.01 }]);

    expect(x.length).toBe(0.01 * SR + 100);
  });
});

describe("room", () => {
  /** A click: one sample at full level. */
  const CLICK = Float64Array.of(1);

  it("adds its tail to a sound's length, and passes the sound dry until the shortest comb's echo, 19.7 ms on", () => {
    const x = room(CLICK, { tail: 0.3 });

    const firstEcho = x.findIndex((v, i) => i > 0 && v !== 0);
    expect({ length: x.length, dry: x[0], firstEcho }).toEqual({
      length: 1 + 0.3 * SR,
      dry: 1,
      firstEcho: Math.round(0.0197 * SR),
    });
  });

  it("smears its first echo through its two all-passes: a quarter of the click, from one comb of four, halved and turned over twice, at its mix", () => {
    const x = room(CLICK, { mix: 0.2, tail: 0.3 });

    expect(x[Math.round(0.0197 * SR)]).toBeCloseTo(0.25 * 0.5 * 0.5 * 0.2, 9);
  });

  it("lets its echoes fall 60 dB over its decay where it damps none of their highs", () => {
    const x = room(CLICK, { decay: 0.2, tail: 0.3, damp: 20000 });

    const fall = levelOf(x, 0.02, 0.06) - levelOf(x, 0.22, 0.26);
    expect({ atLeast59: fall >= 59, atMost62: fall <= 62 }).toEqual({
      atLeast59: true,
      atMost62: true,
    });
  });

  it("damps its echoes' highs as it is told: late in its tail, little of their energy over 2 kHz at a damp of 1 kHz, and most at 20 kHz", () => {
    const highsOf = (damp: number): number =>
      energyShares(
        room(CLICK, { tail: 0.3, damp }).subarray(Math.round(0.1 * SR)),
      ).over(2000);

    expect({
      damped: highsOf(1000) < 0.05,
      bright: highsOf(20000) > 0.5,
    }).toEqual({
      damped: true,
      bright: true,
    });
  });

  it("raises its echoes with its mix: twice the mix, twice as loud", () => {
    const echoes = (mix: number): number =>
      levelOf(room(CLICK, { mix, tail: 0.2 }), 0.02, 0.2);

    expect(echoes(0.4) - echoes(0.2)).toBeCloseTo(decibels(2), 6);
  });
});
