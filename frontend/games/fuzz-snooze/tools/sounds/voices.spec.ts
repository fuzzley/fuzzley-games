import {
  SR,
  type Signal,
  amplitudeAt,
  energyShares,
  loudness,
  pitch,
} from "@fz/dev/synth";
import { type Hiss, type Tone, blended, runOf } from "./voices.mjs";

/** A tone of a second at 1,000 Hz, at full scale, that dies away in a straight line. */
const TONE: Tone = { seconds: 1, from: 1000, gain: 1, curve: 1 };

/** A hiss of a second about 1,000 Hz, at full scale, that dies away in a straight line. */
const HISS: Hiss = {
  seconds: 1,
  from: 1000,
  narrow: 4,
  gain: 1,
  curve: 1,
  seed: 7,
};

/** The loudest sample of a silent stretch, as `loudness()` reads one. */
const SILENT = expect.closeTo(0, 6) as unknown;

/** Returns the sound of tones alone, as loud as they are given. */
function tonesAlone(...tones: readonly Tone[]): Signal {
  return blended({ name: "tones", tones, gain: 1 });
}

/** Returns the sound of a hiss alone, as loud as it is given. */
function hissAlone(hiss: Hiss): Signal {
  return blended({ name: "hiss", hisses: [hiss], gain: 1 });
}

/** Returns a stretch of a sound, from one time to another, in seconds. */
function stretch(x: Signal, from: number, to: number): Signal {
  return x.subarray(Math.round(from * SR), Math.round(to * SR));
}

/** Returns the loudest sample of a stretch of a sound, from one time to another in seconds, 1 for full scale. */
function loudestOf(x: Signal, from: number, to: number): number {
  return 10 ** (loudness(stretch(x, from, to)).peak / 20);
}

/** Returns where the energy of a stretch of a sound centers, from one time to another in seconds, in Hz. */
function centerOf(x: Signal, from: number, to: number): number {
  return energyShares(stretch(x, from, to)).centroid;
}

describe("blended", () => {
  it("raises a tone to its gain over its attack, and has it die away on its curve", () => {
    const x = tonesAlone({ ...TONE, gain: 0.5, attack: 0.2, curve: 2 });

    // Each stretch is a turn of the tone, about a time.
    const levels = [0.1, 0.2, 0.6].map((t) =>
      loudestOf(x, t - 0.0005, t + 0.0005),
    );
    expect(levels).toEqual([
      expect.closeTo(0.25, 2),
      expect.closeTo(0.5, 2),
      expect.closeTo(0.125, 2),
    ]);
  });

  it("raises a tone over 5 ms and a hiss over 3 where neither says", () => {
    expect(tonesAlone(TONE)).toEqual(tonesAlone({ ...TONE, attack: 0.005 }));
    expect(hissAlone(HISS)).toEqual(hissAlone({ ...HISS, attack: 0.003 }));
  });

  it("glides a tone from its first pitch to its last, by ratio", () => {
    const x = tonesAlone({ ...TONE, from: 500, to: 2000 });

    expect(centerOf(x, 0, 0.02)).toBeLessThan(700);
    expect(centerOf(x, 0.49, 0.51) / 1000).toBeCloseTo(1, 1);
    expect(centerOf(x, 0.9, 0.92)).toBeGreaterThan(1500);
  });

  it("wobbles a tone's pitch each way by its share, as often as its rate", () => {
    const x = tonesAlone({ ...TONE, wobble: { rate: 5, by: 0.2 } });

    // A quarter and three quarters of the way through a turn of the wobble.
    const [high, low] = [0.05, 0.15].map((t) => {
      const part = stretch(x, t - 0.01, t + 0.01);
      return amplitudeAt(part, 1200) / amplitudeAt(part, 800);
    });
    expect({ high, low }).toEqual({
      high: expect.toSatisfy((ratio: number) => ratio > 5) as unknown,
      low: expect.toSatisfy((ratio: number) => ratio < 1 / 5) as unknown,
    });
  });

  it("passes a hiss through its band alone, which glides from its first middle to its last", () => {
    const x = hissAlone({ ...HISS, from: 500, to: 4000 });

    expect(centerOf(x, 0, 0.1)).toBeLessThan(1000);
    expect(centerOf(x, 0.8, 0.9)).toBeGreaterThan(2500);
  });

  it("makes a hiss of one noise each time, and of another from another seed", () => {
    expect(hissAlone(HISS)).toEqual(hissAlone(HISS));
    expect(hissAlone({ ...HISS, seed: 8 })).not.toEqual(hissAlone(HISS));
  });

  it.each([
    {
      voice: "tone to a tenth",
      whole: tonesAlone(TONE),
      chopped: tonesAlone({ ...TONE, flutter: 4 }),
      left: 0.1,
    },
    {
      voice: "hiss to nothing",
      whole: hissAlone(HISS),
      chopped: hissAlone({ ...HISS, flutter: 4 }),
      left: 0,
    },
  ])(
    "cuts a fluttering $voice for the second half of each turn",
    ({ whole, chopped, left }) => {
      const cut = Array.from(stretch(whole, 0.13, 0.24), (v) => v * left);

      expect(stretch(chopped, 0, 0.12)).toEqual(stretch(whole, 0, 0.12));
      expect(Array.from(stretch(chopped, 0.13, 0.24))).toEqual(
        cut.map((v) => expect.closeTo(v, 12) as unknown),
      );
    },
  );

  it("sounds its tones and its hisses together, as long as the one that ends last", () => {
    const tone = { ...TONE, seconds: 0.5 };

    const x = blended({ name: "both", tones: [tone], hisses: [HISS], gain: 1 });

    const toneOnly = tonesAlone(tone);
    const summed = Array.from(
      hissAlone(HISS),
      (v, i) => expect.closeTo(v + (toneOnly[i] ?? 0), 12) as unknown,
    );
    expect(Array.from(x)).toEqual(summed);
  });

  it("starts each voice at its time, and stays silent for 10 ms after the last ends", () => {
    const x = tonesAlone(
      { ...TONE, at: 0.1, seconds: 0.1 },
      { ...TONE, at: 0.3, seconds: 0.1 },
    );

    expect({
      ms: Math.round((x.length / SR) * 1000),
      before: loudestOf(x, 0, 0.1),
      first: loudestOf(x, 0.1, 0.2),
      between: loudestOf(x, 0.2, 0.3),
      last: loudestOf(x, 0.3, 0.4),
      after: loudestOf(x, 0.4, 0.41),
    }).toEqual({
      ms: 410,
      before: SILENT,
      first: expect.closeTo(1, 1) as unknown,
      between: SILENT,
      last: expect.closeTo(1, 1) as unknown,
      after: SILENT,
    });
  });

  it("scales its voices together by the recipe's gain", () => {
    const whole = tonesAlone(TONE);

    const x = blended({ name: "half", tones: [TONE], gain: 0.5 });

    expect(loudness(x).rms - loudness(whole).rms).toBeCloseTo(-6.02, 2);
  });

  it("softens the whole, a pitch where it says 3 dB down and one far over it far more", () => {
    const levelOver = (soften: number): number =>
      loudness(blended({ name: "soft", tones: [TONE], gain: 1, soften })).rms -
      loudness(tonesAlone(TONE)).rms;

    expect(levelOver(1000)).toBeCloseTo(-3, 0);
    expect(levelOver(100)).toBeLessThan(-18);
  });

  it("starts at zero, even a hiss, and ends at it, even softened and still dying away", () => {
    const x = blended({
      name: "soft",
      hisses: [{ ...HISS, curve: 0.1 }],
      gain: 1,
      soften: 60,
    });

    expect([x[0], x.at(-1)]).toEqual([
      expect.closeTo(0, 12),
      expect.closeTo(0, 12),
    ]);
  });
});

describe("runOf", () => {
  it("plays its notes alike, one after another", () => {
    const alike = { seconds: 0.1, gain: 0.5, curve: 2 };

    expect(runOf(["C5", "G5"], 0.2, alike)).toEqual([
      { ...alike, at: 0, from: pitch("C5") },
      { ...alike, at: 0.2, from: pitch("G5") },
    ]);
  });
});
