import { readFileSync, statSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordingPrinter } from "@fz/dev/script";
import {
  type RunProgram,
  SPRITE_DIGEST,
  builtSpriteOf,
  fakeFfmpeg,
  missingFfmpeg,
  spriteDigestOf,
} from "@fz/dev/sounds";
import { SR, type Signal, energyShares, osc, wav } from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import { SOUNDS } from "../src/view/sounds/sounds";
import {
  RECIPES,
  type Recipe,
  SPRITE_FOLDER,
  finished,
  run,
} from "./build-sounds.mjs";
import pinnedMeasures from "./sounds/measures.json";

/** Describes a sound by its pinned measures, taken from the port as it was first made. */
interface Measures {
  /** Its length, in milliseconds. */
  readonly ms: number;
  /** Its loudest sample, in dB below full scale: the design's peak. */
  readonly peak: number;
  /** Its level over its whole length, in dB below full scale. */
  readonly rms: number;
  /** Where its energy centers, in Hz. */
  readonly centroid: number;
}

/** The pinned measures of the game's sounds, by name. */
const PINNED: ReadonlyMap<string, Measures> = new Map(
  Object.entries(pinnedMeasures),
);

/** Returns an amplitude in dB. */
function decibels(amplitude: number): number {
  return 20 * Math.log10(amplitude);
}

/** Describes a recipe's sound, finished and measured, beside its pinned measures. */
interface Measured extends Measures {
  readonly name: string;
  readonly x: Signal;
  /** When it peaks, in milliseconds from its start. */
  readonly peakAtMs: number;
  /** The share of its energy under 200 Hz, from 0 to 1. */
  readonly low: number;
  /** The share of its energy over 6 kHz, from 0 to 1. */
  readonly high: number;
  readonly pinned: Measures;
}

/**
 * Returns a recipe's sound, finished and measured as its measures were
 * pinned, its energy read by `energyShares()`, or throws for one with no
 * measures pinned.
 */
function measured(recipe: Recipe): Measured {
  const pinned = PINNED.get(recipe.name);
  if (pinned === undefined) {
    throw new Error(`No measures are pinned for "${recipe.name}".`);
  }
  const x = finished(recipe);
  let loudest = 0;
  let loudestAt = 0;
  let energy = 0;
  x.forEach((v, i) => {
    if (Math.abs(v) > loudest) {
      loudest = Math.abs(v);
      loudestAt = i;
    }
    energy += v * v;
  });
  const shares = energyShares(x);
  return {
    name: recipe.name,
    x,
    ms: (x.length / SR) * 1000,
    peak: decibels(loudest),
    rms: 10 * Math.log10(energy / x.length),
    centroid: shares.centroid,
    peakAtMs: (loudestAt / SR) * 1000,
    low: shares.under(200),
    high: shares.over(6000),
    pinned,
  };
}

/** Every recipe's sound, finished and measured once for every case. */
const MEASURED = RECIPES.map(measured);

/** Returns a recipe's sound, finished and measured, by its name, or throws for a name no recipe has. */
function measuredOf(name: string): Measured {
  const found = MEASURED.find((sound) => sound.name === name);
  if (found === undefined) throw new Error(`No recipe makes "${name}".`);
  return found;
}

/** The sprite the recipes make now. */
const SPRITE = builtSpriteOf(
  MEASURED.map(({ name, x }) => ({ name, takes: [x] })),
);

/** The most a format of the sprite may weigh, in bytes. */
const SPRITE_BUDGET = 250 * 1024;

describe("the recipes", () => {
  it("make every sound of the view's, each once, in the view's order", () => {
    expect(RECIPES.map(({ name }) => name)).toEqual(SOUNDS);
  });
});

describe("the shipped sprite", () => {
  it("holds every sound of the view's, by name, in its order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUNDS);
  });

  it("lays each sound where the recipes lay it now, to the byte", () => {
    expect(SPRITE.packed.json).toBe(
      readFileSync(join(SPRITE_FOLDER, "sprite.json"), "utf8"),
    );
  });

  it("was encoded from the sprite the recipes make now: once a recipe changes, `yarn build:sounds` encodes it again", () => {
    expect(spriteDigestOf(SPRITE.wav)).toBe(
      readFileSync(join(SPRITE_FOLDER, SPRITE_DIGEST), "utf8"),
    );
  });

  it("loops none of its sounds: each plays once, with something the player sees", () => {
    expect(Object.values(shipped.spritemap).filter(({ loop }) => loop)).toEqual(
      [],
    );
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 250 KB or less",
    (file) => {
      expect(statSync(join(SPRITE_FOLDER, file)).size).toBeLessThanOrEqual(
        SPRITE_BUDGET,
      );
    },
  );
});

describe("each sound, held to its pinned measures", () => {
  it("pins measures for every sound of the view's, in its order, and no other", () => {
    expect([...PINNED.keys()]).toEqual(SOUNDS);
  });

  it.each(MEASURED)(
    "$name lasts as long as pinned, within 10%",
    ({ ms, pinned }) => {
      expect(Math.abs(ms / pinned.ms - 1)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name peaks at its pinned peak, the design's, within 0.1 dB",
    ({ peak, pinned }) => {
      expect(Math.abs(peak - pinned.peak)).toBeLessThanOrEqual(0.1);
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
});

describe("each sound, held to the design's bounds", () => {
  it.each(MEASURED)(
    "$name keeps no more than 3% of its energy under 200 Hz, which a phone's speaker loses",
    ({ low }) => {
      expect(low).toBeLessThanOrEqual(0.03);
    },
  );

  it.each(MEASURED)(
    "$name keeps no more than 0.1% of its energy over 6 kHz, where a small speaker turns harsh",
    ({ high }) => {
      expect(high).toBeLessThanOrEqual(0.001);
    },
  );

  it.each(MEASURED)(
    "$name starts and ends at zero, peaks no sooner than 2 ms in, and never above -3 dBFS",
    ({ x, peakAtMs, peak }) => {
      expect({
        atZero: x[0] === 0 && x.at(-1) === 0,
        lateEnough: peakAtMs >= 2,
        over: peak > -3,
      }).toEqual({ atZero: true, lateEnough: true, over: false });
    },
  );

  it("is quietest where heard most: a move peaks at -22 dBFS, and a clear of 4 rows at -4", () => {
    expect([measuredOf("move").peak, measuredOf("row-4").peak]).toEqual([
      expect.closeTo(-22, 6),
      expect.closeTo(-4, 6),
    ]);
  });
});

describe("finished", () => {
  /** A tenth of a second at a steady level, off the middle. */
  const make = (): Signal => new Float64Array(0.1 * SR).fill(0.5);

  /** Returns a finished sound's level a number of samples from its end. */
  const fromEnd = (x: Signal, samples: number): number =>
    x[x.length - 1 - samples] ?? Number.NaN;

  it("brings a sound to its peak, its start faded in over a millisecond on the design's curve and its end out over 3 ms, so it starts and ends at zero", () => {
    const x = finished({ name: "level", peak: -6, make });

    const top = 10 ** (-6 / 20);
    expect({
      first: x[0],
      quarterIn: x[Math.round(0.00025 * SR)],
      held: x[Math.round(0.05 * SR)],
      halfwayOut: fromEnd(x, Math.round(0.0015 * SR)),
      last: x.at(-1),
    }).toEqual({
      first: 0,
      quarterIn: expect.closeTo(top * Math.sin(Math.PI / 8) ** 2, 6) as unknown,
      held: expect.closeTo(top, 6) as unknown,
      halfwayOut: expect.closeTo(top / 2, 2) as unknown,
      last: 0,
    });
  });

  it("fades a sound's end out over its recipe's fade, where it gives one", () => {
    const x = finished({ name: "level", peak: -6, fadeOut: 0.05, make });

    expect(fromEnd(x, Math.round(0.025 * SR))).toBeCloseTo(
      10 ** (-6 / 20) / 2,
      2,
    );
  });
});

/** A short, low tone, which a spec builds in place of the game's sounds. */
const LOW: Recipe = {
  name: "low",
  peak: -10,
  make: () => osc("sine", 500, 0.05),
};

/** A shorter, higher tone. */
const HIGH: Recipe = {
  name: "high",
  peak: -20,
  make: () => osc("sine", 1500, 0.03),
};

describe("run", () => {
  let wavFolder = "";
  let spriteFolder = "";

  beforeEach(async () => {
    wavFolder = await mkdtemp(join(tmpdir(), "fuzz-dump-sounds-"));
    spriteFolder = await mkdtemp(join(tmpdir(), "fuzz-dump-sprite-"));
  });

  afterEach(async () => {
    await rm(wavFolder, { recursive: true, force: true });
    await rm(spriteFolder, { recursive: true, force: true });
  });

  /** Runs the build over the spec's tones, into its folders, with an ffmpeg that runs or none, as where it isn't on the path. */
  async function build(runFfmpeg: RunProgram = missingFfmpeg) {
    const printer = recordingPrinter();
    const code = await run([], {
      ...printer,
      recipes: [LOW, HIGH],
      wavFolder,
      spriteFolder,
      runFfmpeg,
    });
    return { code, out: printer.out };
  }

  it("writes each sound, finished, as a WAV named for it, and the sprite of them with its map, leaving the game's as it is without ffmpeg", async () => {
    const { code, out } = await build();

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
      game: [],
    });
  });

  it("encodes the sprite into the game's sounds with ffmpeg, AAC at 96 kb/s as the design's was, its map and its WAV's digest beside it", async () => {
    const { code } = await build(fakeFfmpeg);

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
      digest: spriteDigestOf(spriteWav),
    });
  });

  it("hands on its command line: asked for the usage, it writes nothing", async () => {
    const code = await run(["--help"], {
      ...recordingPrinter(),
      recipes: [LOW, HIGH],
      wavFolder,
      spriteFolder,
      runFfmpeg: missingFfmpeg,
    });

    expect({ code, wavs: await readdir(wavFolder) }).toEqual({
      code: 0,
      wavs: [],
    });
  });
});
