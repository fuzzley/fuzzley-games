import { statSync } from "node:fs";
import { join } from "node:path";
import {
  type BuiltSprite,
  type MeasuredSound,
  builtSpriteOf,
  changedBuiltFiles,
  measuredSounds,
  soundNamed,
  spriteDigestOf,
} from "@fz/dev/sounds";
import {
  SR,
  type Signal,
  amplitudeAt,
  loudestNoteOf,
  loudness,
  mix,
  osc,
  pitch,
} from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import { SOUND_NAMES } from "../src/view/sounds/sounds";
import { type Recipe, SOUND_BUILD, leveled } from "./build-sounds.mjs";
import { RECIPES as ANSWERS } from "./sounds/answers.mjs";
import { RECIPES as HOUSE } from "./sounds/house.mjs";
import pinnedMeasures from "./sounds/measures.json";
import { RECIPES as REQUESTS } from "./sounds/requests.mjs";

/** Returns an amplitude in dB. */
function decibels(amplitude: number): number {
  return 20 * Math.log10(amplitude);
}

/** Returns the sum of some numbers. */
function sum(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

/** Every recipe's sound, finished and measured once for every case, beside its pinned measures. */
const MEASURED = measuredSounds(SOUND_BUILD, pinnedMeasures);

/**
 * The notes of the house's key, `@fz/dev/synth`'s C major pentatonic, from
 * C4 to C6, by the names the design gives a slot's note.
 */
const SCALE: readonly string[] = [
  "C4",
  "D4",
  "E4",
  "G4",
  "A4",
  "C5",
  "D5",
  "E5",
  "G5",
  "A5",
  "C6",
];

/** Returns the sprite of some sounds, finished and measured, as the build packs it. */
function spriteOfSounds(sounds: readonly MeasuredSound[]): BuiltSprite {
  return builtSpriteOf(sounds.map(({ name, x }) => ({ name, takes: [x] })));
}

/** The sprite the recipes make now. */
const SPRITE = spriteOfSounds(MEASURED);

/**
 * The SHA-256 of the WAV of Demo 1's sprite, as `sha256sum` writes it: the
 * dressing room's 41 sounds, all its recipes made then.
 */
const DEMO_1_SPRITE =
  "28d34464cb4b2fab04e1e297c369fa38968a7fed27ed8f4112ebba9ef1455b6b  sprite.wav\n";

/** The most a format of the sprite may weigh, in bytes. */
const SPRITE_BUDGET = 420 * 1024;

describe("the recipes", () => {
  it("make every sound of the view's, each once, in the view's order", () => {
    expect(SOUND_BUILD.recipes.map(({ name }) => name)).toEqual(SOUND_NAMES);
  });

  it("leave each sound the dressing room plays as Demo 1 shipped it, though the picture's now follow a request's in the sprite: packed alone, they make Demo 1's sprite, sample for sample", () => {
    const later = new Set(
      [...REQUESTS, ...HOUSE, ...ANSWERS].map(({ name }) => name),
    );

    const demo1 = spriteOfSounds(
      MEASURED.filter(({ name }) => !later.has(name)),
    );

    expect(spriteDigestOf(demo1.wav)).toBe(DEMO_1_SPRITE);
  });
});

describe("the shipped sprite", () => {
  it("holds every sound of the view's, by name, in its order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUND_NAMES);
  });

  it("is laid out and encoded from the sprite the recipes make now, to the byte: once a recipe changes, `yarn build:sounds` ships it again", () => {
    expect(changedBuiltFiles(SPRITE, SOUND_BUILD.spriteFolder)).toEqual([]);
  });

  it("loops none of its sounds: `charging` plays once while a finger is held", () => {
    expect(Object.values(shipped.spritemap).filter(({ loop }) => loop)).toEqual(
      [],
    );
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 420 KB or less",
    (file) => {
      expect(
        statSync(join(SOUND_BUILD.spriteFolder, file)).size,
      ).toBeLessThanOrEqual(SPRITE_BUDGET);
    },
  );
});

describe("each sound, held to its pinned measures", () => {
  it("pins a baseline for every sound of the view's, in order, and no other", () => {
    expect(Object.keys(pinnedMeasures)).toEqual(SOUND_NAMES);
  });

  it.each(MEASURED)(
    "$name lasts as long as pinned, within 10%",
    ({ ms, pinned }) => {
      expect(Math.abs(ms / pinned.ms - 1)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name peaks at its pinned peak, within 1 dB",
    ({ peak, pinned }) => {
      expect(Math.abs(peak - pinned.peak)).toBeLessThanOrEqual(1);
    },
  );

  it.each(MEASURED)(
    "$name sits at its pinned level, within 1 dB",
    ({ rms, pinned }) => {
      expect(Math.abs(rms - pinned.rms)).toBeLessThanOrEqual(1);
    },
  );

  it.each(MEASURED)(
    "$name centers its energy where pinned, within 15%",
    ({ centroid, pinned }) => {
      expect(Math.abs(centroid / pinned.centroid - 1)).toBeLessThanOrEqual(
        0.15,
      );
    },
  );

  it.each(MEASURED)(
    "$name keeps as much of its energy from 250 to 900 Hz as pinned, within 10 points",
    ({ shares, pinned }) => {
      expect(
        Math.abs(shares.between(250, 900) - pinned.mid),
      ).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name keeps under 3% of its energy above 6 kHz",
    ({ shares }) => {
      expect(shares.over(6000)).toBeLessThan(0.03);
    },
  );

  it.each(MEASURED)(
    "$name starts and ends at zero, and never peaks above -3 dBFS",
    ({ x, peak }) => {
      expect({
        atZero: x[0] === 0 && x.at(-1) === 0,
        over: peak > -3,
      }).toEqual({ atZero: true, over: false });
    },
  );
});

describe("wearing", () => {
  it.each([
    ["hat", "C5"],
    ["neck", "D5"],
    ["glasses", "E5"],
    ["seat", "G4"],
    ["face", "A5"],
  ])(
    "puts a thing on the %s on its note, %s, the note of the scale it rings loudest",
    (slot, note) => {
      expect(loudestNoteOf(soundNamed(MEASURED, `${slot}-on`).x, SCALE)).toBe(
        note,
      );
    },
  );
});

/** Returns a sound's level over each of some equal parts of it, from its first, in dB below full scale. */
function levelsOf(x: Signal, parts: number): readonly number[] {
  return Array.from({ length: parts }, (_, k) => {
    const part = x.subarray(
      Math.round((k * x.length) / parts),
      Math.round(((k + 1) * x.length) / parts),
    );
    return loudness(part).rms;
  });
}

describe("the fur", () => {
  it.each([
    ["charge-1", "C5"],
    ["charge-2", "E5"],
    ["charge-3", "G5"],
  ])("rises a level of static with %s, landing on %s", (sound, note) => {
    expect(loudestNoteOf(soundNamed(MEASURED, sound).x, SCALE)).toBe(note);
  });

  it("hums while a finger is held, louder each quarter and 6 dB or more louder in its last than its first, with no ending of its own: its last 100 ms within 1 dB of its loudest", () => {
    const { x } = soundNamed(MEASURED, "charging");

    const quarters = levelsOf(x, 4);
    const steps = levelsOf(x, Math.round((x.length / SR) * 10));

    expect({
      louderEachQuarter: quarters
        .slice(1)
        .every((level, k) => level > (quarters[k] ?? level)),
      rise: (quarters.at(-1) ?? -Infinity) - (quarters[0] ?? Infinity) >= 6,
      lastWithin1Db: Math.max(...steps) - (steps.at(-1) ?? -Infinity) <= 1,
    }).toEqual({ louderEachQuarter: true, rise: true, lastWithin1Db: true });
  });
});

describe("the wish ladder", () => {
  it.each([
    ["wish-1", "C5"],
    ["wish-2", "E5"],
    ["wish-3", "G5"],
  ])("rings %s on its bell up the ladder, %s", (sound, note) => {
    expect(loudestNoteOf(soundNamed(MEASURED, sound).x, SCALE)).toBe(note);
  });
});

describe("a request", () => {
  it.each([
    ["star-1", "C6", "C5"],
    ["star-2", "E6", "E5"],
    ["star-3", "G6", "G5"],
  ])(
    "lights %s on its bell up the card, %s, the loudest of C6, E6 and G6, over a hum an octave under it, %s, about as strong",
    (sound, note, hum) => {
      const { x } = soundNamed(MEASURED, sound);

      expect({
        note: loudestNoteOf(x, ["C6", "E6", "G6"]),
        hum: amplitudeAt(x, pitch(hum)) / amplitudeAt(x, pitch(note)),
      }).toEqual({ note, hum: expect.closeTo(1, 0) as unknown });
    },
  );
});

/**
 * Transforms a signal to its spectrum in place, by a radix-2 fast Fourier
 * transform, its real and imaginary parts each a power of two long. Handed
 * a spectrum with its imaginary part negated, it leaves the signal, times
 * its length, in the real part.
 */
function transform(real: Float64Array, imaginary: Float64Array): void {
  const size = real.length;
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j] ?? 0, real[i] ?? 0];
      [imaginary[i], imaginary[j]] = [imaginary[j] ?? 0, imaginary[i] ?? 0];
    }
  }
  for (let span = 2; span <= size; span *= 2) {
    const half = span / 2;
    for (let start = 0; start < size; start += span) {
      for (let k = 0; k < half; k++) {
        const turnReal = Math.cos((-2 * Math.PI * k) / span);
        const turnImaginary = Math.sin((-2 * Math.PI * k) / span);
        const low = start + k;
        const high = low + half;
        const [highReal = 0, highImaginary = 0] = [real[high], imaginary[high]];
        const [lowReal = 0, lowImaginary = 0] = [real[low], imaginary[low]];
        const partReal = highReal * turnReal - highImaginary * turnImaginary;
        const partImaginary =
          highReal * turnImaginary + highImaginary * turnReal;
        real[high] = lowReal - partReal;
        imaginary[high] = lowImaginary - partImaginary;
        real[low] = lowReal + partReal;
        imaginary[low] = lowImaginary + partImaginary;
      }
    }
  }
}

/** Returns the gain of the A-weighting curve at a frequency, in Hz, which follows how well the ear hears each. */
function aWeighting(hz: number): number {
  const square = hz * hz;
  const mids = Math.sqrt((square + 107.7 ** 2) * (square + 737.9 ** 2));
  const ends = (square + 20.6 ** 2) * (square + 12194 ** 2);
  return (1.2589 * 12194 ** 2 * square * square) / (ends * mids);
}

/**
 * Returns how loud a sound is heard, as the design judges it: the energy of
 * its loudest 200 ms, A-weighted, in dB.
 */
function heardOf(x: Signal): number {
  const size = 2 ** Math.ceil(Math.log2(x.length));
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  real.set(x);
  transform(real, imaginary);
  for (let bin = 0; bin < size; bin++) {
    const weight = aWeighting((Math.min(bin, size - bin) * SR) / size);
    real[bin] = (real[bin] ?? 0) * weight;
    imaginary[bin] = -(imaginary[bin] ?? 0) * weight;
  }
  transform(real, imaginary);
  const span = Math.round(0.2 * SR);
  const powerAt = (i: number): number => ((real[i] ?? 0) / size) ** 2;
  let energy = 0;
  let most = 0;
  for (let i = 0; i < x.length; i++) {
    energy += powerAt(i) - (i >= span ? powerAt(i - span) : 0);
    most = Math.max(most, energy);
  }
  return 10 * Math.log10(most / span);
}

describe("heardOf", () => {
  it("hears a steady tone at 1 kHz at its level, and one at 100 Hz about 19 dB under it, as the A-weighting does", () => {
    const tone = (hz: number): Signal => osc("sine", hz, 0.5);

    expect([heardOf(tone(1000)), heardOf(tone(100))]).toEqual([
      expect.closeTo(-3, 1),
      expect.closeTo(-3 - 19.1, 0),
    ]);
  });

  it("hears a tone of a tenth of a second 3 dB under a longer one, its energy spread over 200 ms", () => {
    const tone = (seconds: number): Signal => osc("sine", 1000, seconds);

    expect(heardOf(tone(0.1)) - heardOf(tone(0.5))).toBeCloseTo(-3, 1);
  });
});

describe("the room things' answers", () => {
  /** How loud furniture set down is heard. */
  const place = heardOf(soundNamed(MEASURED, "place").x);

  it.each(ANSWERS.map(({ name }) => soundNamed(MEASURED, name)))(
    "$name is heard no louder than `place`, by its loudest 200 ms",
    ({ x }) => {
      expect(heardOf(x)).toBeLessThanOrEqual(place);
    },
  );
});

describe("leveled", () => {
  it("brings a sound to a level over its whole length where its peak stays under the one given", () => {
    const x = leveled(osc("sine", 440, 0.1), -20, -3);

    expect(loudness(x).rms).toBeCloseTo(-20, 6);
  });

  it("brings a sound no higher than the peak given, short of its level", () => {
    const x = leveled(osc("sine", 440, 0.1), -3, -6);

    expect(loudness(x).peak).toBeCloseTo(-6, 6);
  });

  it("throws for a sound that is silent", () => {
    expect(() => leveled(new Float64Array(10), -20, -3)).toThrow(/silent/);
  });
});

describe("finish", () => {
  /** A steady tone of a second, off the middle, as loud at its end as at its start. */
  const make = (): Signal => osc("sine", 1000, 1).map((v) => v + 0.5);

  it("cuts a sound to its length, starting and ending at zero, at its level", () => {
    const x = SOUND_BUILD.finish({
      name: "tone",
      seconds: 0.3,
      rms: -20,
      make,
    });

    expect({
      ms: (x.length / SR) * 1000,
      atZero: x[0] === 0 && x.at(-1) === 0,
      rms: loudness(x).rms,
    }).toEqual({
      ms: expect.closeTo(300, 6) as unknown,
      atZero: true,
      rms: expect.closeTo(-20, 6) as unknown,
    });
  });

  it("brings no sound past the shared peak, of -3.5 dB, whatever its level", () => {
    const x = SOUND_BUILD.finish({ name: "tone", seconds: 0.3, rms: 0, make });

    expect(loudness(x).peak).toBeCloseTo(-3.5, 6);
  });

  it("hears a sound in more of the room as its recipe asks: its tail past a short tone more than twice as loud at twice the room's level", () => {
    const tone = (): Signal => osc("sine", 600, 0.1);
    const tailOf = (inRoom: Pick<Recipe, "room">): number => {
      const x = SOUND_BUILD.finish({
        name: "tone",
        seconds: 0.3,
        rms: -20,
        make: tone,
        ...inRoom,
      });
      const energy = (from: number): number =>
        sum(x.subarray(from).map((v) => v ** 2));
      return energy(Math.round(0.1 * SR)) / energy(0);
    };

    expect(tailOf({ room: 2 }) / tailOf({})).toBeGreaterThan(2);
  });

  it("cuts a sound's rumble gently, by 9 to 12 dB at 30 Hz, and its highs steeply, by 30 dB or more at 12 kHz", () => {
    // Three tones as loud: under the rumble's cut, in the middle, and well
    // over the highs' cut.
    const tones = [30, 600, 12000];
    const make = (): Signal => mix(tones.map((freq) => osc("sine", freq, 0.5)));

    const x = SOUND_BUILD.finish({
      name: "tones",
      seconds: 0.5,
      rms: -20,
      make,
    });

    const [rumble = 0, middle = 0, highs = 0] = tones.map((freq) =>
      decibels(amplitudeAt(x, freq)),
    );
    expect({
      rumbleCutBy9To12: middle - rumble >= 9 && middle - rumble <= 12,
      highsCutBy30: middle - highs >= 30,
    }).toEqual({ rumbleCutBy9To12: true, highsCutBy30: true });
  });
});
