import { readFileSync, statSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordingPrinter } from "@fz/dev/script";
import { type RunProgram, fakeFfmpeg, missingFfmpeg } from "@fz/dev/sounds";
import {
  SR,
  type Signal,
  amplitudeAt,
  mix,
  osc,
  pitch,
  spectrum,
  wav,
} from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import { designText } from "../src/testing/design_files";
import { SOUND_NAMES } from "../src/view/sounds/sounds";
import {
  RECIPES,
  type Recipe,
  SPRITE_DIGEST,
  SPRITE_FOLDER,
  type Sprite,
  digestOf,
  finished,
  leveled,
  run,
  spriteOf,
} from "./build-sounds.mjs";
import { RECIPES as ANSWERS } from "./sounds/answers.mjs";
import { RECIPES as HOUSE } from "./sounds/house.mjs";
import { RECIPES as REQUESTS } from "./sounds/requests.mjs";

/** Describes a sound by the measures the design's table gives it. */
interface Measures {
  readonly ms: number;
  /** Its loudest sample, in dB below full scale. */
  readonly peak: number;
  /** Its level over its whole length, in dB below full scale. */
  readonly rms: number;
  /** The mean frequency of its power, in Hz. */
  readonly centroid: number;
  /** The share of its energy from 250 to 900 Hz, from 0 to 1. */
  readonly mid: number;
  /** The share of its energy above 6 kHz, from 0 to 1. */
  readonly high: number;
}

/** A row of the design's table: a sound's name and its six measures. */
const ROW =
  /^\| ([\w-]+) +\| +(\d+) \| +(-?[\d.]+) \| +(-?[\d.]+) \| +(\d+) \| +([\d.]+)% \| +([\d.]+)% \|$/;

/** Returns the sounds of the design's table, by name, from its text. */
function designMeasures(table: string): ReadonlyMap<string, Measures> {
  return new Map(
    table.split("\n").flatMap((line) => {
      const row = ROW.exec(line);
      if (row === null) return [];
      const [, name = "", ms, peak, rms, centroid, mid, high] = row;
      return [
        [
          name,
          {
            ms: Number(ms),
            peak: Number(peak),
            rms: Number(rms),
            centroid: Number(centroid),
            mid: Number(mid) / 100,
            high: Number(high) / 100,
          },
        ],
      ];
    }),
  );
}

/** The design's measures of its sounds, by name, from its table. */
const DESIGN = designMeasures(designText("sound/measures.md"));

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

/**
 * Returns a sound measured as the design's table measures one: its power
 * read by one transform over its whole length, padded with silence to a
 * power of two, so its numbers mean the same.
 */
function measuresOf(x: Signal): Measures {
  const size = 2 ** Math.ceil(Math.log2(x.length));
  const padded = new Float64Array(size);
  padded.set(x);
  const bins = [...spectrum(padded)]
    .map((magnitude, bin) => ({ hz: (bin * SR) / size, power: magnitude ** 2 }))
    .slice(1);
  const total = sum(bins.map(({ power }) => power));
  const shareWhere = (within: (hz: number) => boolean): number =>
    sum(bins.filter(({ hz }) => within(hz)).map(({ power }) => power)) / total;
  return {
    ms: (x.length / SR) * 1000,
    peak: decibels(x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)),
    rms: 10 * Math.log10(sum(x.map((v) => v ** 2)) / x.length),
    centroid: sum(bins.map(({ hz, power }) => hz * power)) / total,
    mid: shareWhere((hz) => hz >= 250 && hz <= 900),
    high: shareWhere((hz) => hz > 6000),
  };
}

/** Describes a recipe's sound, finished and measured, beside the design's measures of it. */
interface Measured extends Measures {
  readonly name: string;
  readonly x: Signal;
  readonly design: Measures;
}

/** Returns a recipe's sound, finished and measured, or throws for one the design has no measures of. */
function measured(recipe: Recipe): Measured {
  const design = DESIGN.get(recipe.name);
  if (design === undefined) {
    throw new Error(`The design measures no sound "${recipe.name}".`);
  }
  const x = finished(recipe);
  return { name: recipe.name, x, ...measuresOf(x), design };
}

/** Every recipe's sound, finished and measured once for every case. */
const MEASURED = RECIPES.map(measured);

/** Returns a recipe's sound, finished and measured, by its name, or throws for a name no recipe has. */
function measuredOf(name: string): Measured {
  const found = MEASURED.find((sound) => sound.name === name);
  if (found === undefined) throw new Error(`No recipe makes "${name}".`);
  return found;
}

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

/** Returns the note a sound rings loudest, of some notes, or of {@link SCALE} if none are given. */
function loudestNoteOf(x: Signal, notes = SCALE): string {
  const heard = notes.map((note) => ({
    note,
    amplitude: amplitudeAt(x, pitch(note)),
  }));
  return heard.reduce((most, each) =>
    each.amplitude > most.amplitude ? each : most,
  ).note;
}

/** Returns the sprite of some sounds, finished and measured, as the build packs it. */
function spriteOfSounds(sounds: readonly Measured[]): Sprite {
  return spriteOf(sounds.map(({ name, x }) => ({ name, takes: [x] })));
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
    expect(RECIPES.map(({ name }) => name)).toEqual(SOUND_NAMES);
  });

  it("leave each sound the dressing room plays as Demo 1 shipped it, though the picture's now follow a request's in the sprite: packed alone, they make Demo 1's sprite, sample for sample", () => {
    const later = new Set(
      [...REQUESTS, ...HOUSE, ...ANSWERS].map(({ name }) => name),
    );

    const demo1 = spriteOfSounds(
      MEASURED.filter(({ name }) => !later.has(name)),
    );

    expect(digestOf(demo1.wav)).toBe(DEMO_1_SPRITE);
  });
});

describe("the shipped sprite", () => {
  it("holds every sound of the view's, by name, in its order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUND_NAMES);
  });

  it("lays each sound where the recipes lay it now, to the byte", () => {
    expect(SPRITE.packed.json).toBe(
      readFileSync(join(SPRITE_FOLDER, "sprite.json"), "utf8"),
    );
  });

  it("was encoded from the sprite the recipes make now: once a recipe changes, `yarn build:sounds` encodes it again", () => {
    expect(digestOf(SPRITE.wav)).toBe(
      readFileSync(join(SPRITE_FOLDER, SPRITE_DIGEST), "utf8"),
    );
  });

  it("loops none of its sounds: `charging` plays once while a finger is held", () => {
    expect(Object.values(shipped.spritemap).filter(({ loop }) => loop)).toEqual(
      [],
    );
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 420 KB or less",
    (file) => {
      expect(statSync(join(SPRITE_FOLDER, file)).size).toBeLessThanOrEqual(
        SPRITE_BUDGET,
      );
    },
  );
});

describe("each sound, held to the design's measures", () => {
  it.each(MEASURED)(
    "$name lasts as long as the design's, within 10%",
    ({ ms, design }) => {
      expect(Math.abs(ms / design.ms - 1)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name peaks at the design's peak, within 1 dB",
    ({ peak, design }) => {
      expect(Math.abs(peak - design.peak)).toBeLessThanOrEqual(1);
    },
  );

  it.each(MEASURED)(
    "$name sits at the design's level, within 1 dB",
    ({ rms, design }) => {
      expect(Math.abs(rms - design.rms)).toBeLessThanOrEqual(1);
    },
  );

  it.each(MEASURED)(
    "$name centers its energy where the design's does, within 15%",
    ({ centroid, design }) => {
      expect(Math.abs(centroid / design.centroid - 1)).toBeLessThanOrEqual(
        0.15,
      );
    },
  );

  it.each(MEASURED)(
    "$name keeps as much of its energy from 250 to 900 Hz as the design's, within 10 points",
    ({ mid, design }) => {
      expect(Math.abs(mid - design.mid)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name keeps under 3% of its energy above 6 kHz",
    ({ high }) => {
      expect(high).toBeLessThan(0.03);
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
      expect(loudestNoteOf(measuredOf(`${slot}-on`).x)).toBe(note);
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
    return 10 * Math.log10(sum(part.map((v) => v ** 2)) / part.length);
  });
}

describe("the fur", () => {
  it.each([
    ["charge-1", "C5"],
    ["charge-2", "E5"],
    ["charge-3", "G5"],
  ])("rises a level of static with %s, landing on %s", (sound, note) => {
    expect(loudestNoteOf(measuredOf(sound).x)).toBe(note);
  });

  it("hums while a finger is held, louder each quarter and 6 dB or more louder in its last than its first, with no ending of its own: its last 100 ms within 1 dB of its loudest", () => {
    const { x } = measuredOf("charging");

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
    expect(loudestNoteOf(measuredOf(sound).x)).toBe(note);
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
      const { x } = measuredOf(sound);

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
  const place = heardOf(measuredOf("place").x);

  it.each(ANSWERS.map(({ name }) => measuredOf(name)))(
    "$name is heard no louder than `place`, by its loudest 200 ms",
    ({ x }) => {
      expect(heardOf(x)).toBeLessThanOrEqual(place);
    },
  );
});

describe("leveled", () => {
  it("brings a sound to a level over its whole length where its peak stays under the one given", () => {
    const x = leveled(osc("sine", 440, 0.1), -20, -3);

    expect(measuresOf(x).rms).toBeCloseTo(-20, 6);
  });

  it("brings a sound no higher than the peak given, short of its level", () => {
    const x = leveled(osc("sine", 440, 0.1), -3, -6);

    expect(measuresOf(x).peak).toBeCloseTo(-6, 6);
  });

  it("throws for a sound that is silent", () => {
    expect(() => leveled(new Float64Array(10), -20, -3)).toThrow(/silent/);
  });
});

describe("finished", () => {
  /** A steady tone of a second, off the middle, as loud at its end as at its start. */
  const make = (): Signal => osc("sine", 1000, 1).map((v) => v + 0.5);

  it("cuts a sound to its length, starting and ending at zero, at its level", () => {
    const x = finished({ name: "tone", seconds: 0.3, rms: -20, make });

    expect({
      ms: measuresOf(x).ms,
      atZero: x[0] === 0 && x.at(-1) === 0,
      rms: measuresOf(x).rms,
    }).toEqual({
      ms: expect.closeTo(300, 6) as unknown,
      atZero: true,
      rms: expect.closeTo(-20, 6) as unknown,
    });
  });

  it("brings no sound past the shared peak, of -3.5 dB, whatever its level", () => {
    const x = finished({ name: "tone", seconds: 0.3, rms: 0, make });

    expect(measuresOf(x).peak).toBeCloseTo(-3.5, 6);
  });

  it("hears a sound in more of the room as its recipe asks: its tail past a short tone more than twice as loud at twice the room's level", () => {
    const tone = (): Signal => osc("sine", 600, 0.1);
    const tailOf = (inRoom: Pick<Recipe, "room">): number => {
      const x = finished({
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

    const x = finished({ name: "tones", seconds: 0.5, rms: -20, make });

    const [rumble = 0, middle = 0, highs = 0] = tones.map((freq) =>
      decibels(amplitudeAt(x, freq)),
    );
    expect({
      rumbleCutBy9To12: middle - rumble >= 9 && middle - rumble <= 12,
      highsCutBy30: middle - highs >= 30,
    }).toEqual({ rumbleCutBy9To12: true, highsCutBy30: true });
  });
});

/** A short, low tone, which a spec builds in place of the game's sounds. */
const LOW: Recipe = {
  name: "low",
  seconds: 0.05,
  rms: -20,
  make: () => osc("sine", 500, 0.05),
};

/** A shorter, higher tone. */
const HIGH: Recipe = {
  name: "high",
  seconds: 0.03,
  rms: -24,
  make: () => osc("sine", 700, 0.03),
};

describe("digestOf", () => {
  it("writes a file's SHA-256 as `sha256sum` does, for the sprite's WAV", () => {
    expect(digestOf(Buffer.alloc(0))).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  sprite.wav\n",
    );
  });
});

describe("run", () => {
  let wavFolder = "";
  let spriteFolder = "";

  beforeEach(async () => {
    wavFolder = await mkdtemp(join(tmpdir(), "house-of-loom-sounds-"));
    spriteFolder = await mkdtemp(join(tmpdir(), "house-of-loom-sprite-"));
  });

  afterEach(async () => {
    await rm(wavFolder, { recursive: true, force: true });
    await rm(spriteFolder, { recursive: true, force: true });
  });

  /** Runs the build over the spec's tones, into its folders, with an ffmpeg that runs or none, as where it isn't on the path. */
  async function build(
    args: readonly string[],
    runFfmpeg: RunProgram = missingFfmpeg,
  ) {
    const printer = recordingPrinter();
    const code = await run(args, {
      ...printer,
      recipes: [LOW, HIGH],
      wavFolder,
      spriteFolder,
      runFfmpeg,
    });
    return { code, out: printer.out, err: printer.err };
  }

  it("writes each sound, finished, as a WAV named for it, and the sprite of them with its map, leaving the game's as it is without ffmpeg", async () => {
    await writeFile(join(spriteFolder, "sprite.ogg"), "the game's sprite");

    const { code, out } = await build([]);

    const high = await readFile(join(wavFolder, "high.wav"));
    const spriteWav = await readFile(join(wavFolder, "sprite.wav"));
    expect({
      code,
      out,
      wavs: (await readdir(wavFolder)).sort(),
      high: high.equals(wav(finished(HIGH))),
      spriteBytes: spriteWav.length,
      map: Object.keys(
        (
          JSON.parse(
            await readFile(join(wavFolder, "sprite.json"), "utf8"),
          ) as { spritemap: object }
        ).spritemap,
      ),
      game: await readdir(spriteFolder),
      ogg: await readFile(join(spriteFolder, "sprite.ogg"), "utf8"),
    }).toEqual({
      code: 0,
      out: [
        `Wrote 2 sounds to ${wavFolder}.`,
        `The sprite: 0.2 s, in ${join(wavFolder, "sprite.wav")}.`,
        expect.stringContaining("ffmpeg isn't on the path") as unknown,
      ],
      wavs: ["high.wav", "low.wav", "sprite.json", "sprite.wav"],
      high: true,
      // The two tones, and a tenth of a second after each, the last's too.
      spriteBytes: 44 + 2 * (0.05 * SR + 0.1 * SR + 0.03 * SR + 0.1 * SR),
      map: ["low", "high"],
      game: ["sprite.ogg"],
      ogg: "the game's sprite",
    });
  });

  it("encodes the sprite into the game's sounds with ffmpeg, AAC at 96 kb/s as the design's was, its map and its WAV's digest beside it", async () => {
    const { code } = await build([], fakeFfmpeg);

    const spriteWav = await readFile(join(wavFolder, "sprite.wav"));
    const shippedText = (file: string): Promise<string> =>
      readFile(join(spriteFolder, file), "utf8");
    expect({
      code,
      game: (await readdir(spriteFolder)).sort(),
      m4a: await shippedText("sprite.m4a"),
      map: await shippedText("sprite.json"),
      digest: await shippedText(SPRITE_DIGEST),
    }).toEqual({
      code: 0,
      game: ["sprite.json", "sprite.m4a", "sprite.ogg", SPRITE_DIGEST],
      m4a: expect.stringContaining(" -b:a 96k ") as unknown,
      map: await readFile(join(wavFolder, "sprite.json"), "utf8"),
      digest: digestOf(spriteWav),
    });
  });

  it("prints the usage asked for and exits with 0, writing nothing", async () => {
    const { code, out } = await build(["--help"]);

    expect({
      code,
      usage: out.join("\n").startsWith("Usage: yarn build:sounds"),
      wavs: await readdir(wavFolder),
    }).toEqual({ code: 0, usage: true, wavs: [] });
  });

  it("prints what is wrong with a command line and the usage as an error, and exits with 2, writing nothing", async () => {
    const { code, err } = await build(["--only", "tab"]);

    expect({
      code,
      err: /^Unknown option '--only'[^]*\n\nUsage:/.test(err.join("\n")),
      wavs: await readdir(wavFolder),
    }).toEqual({ code: 2, err: true, wavs: [] });
  });
});
