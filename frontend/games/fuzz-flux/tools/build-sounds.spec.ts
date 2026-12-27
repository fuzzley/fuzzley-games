import { statSync } from "node:fs";
import { join } from "node:path";
import {
  builtSpriteOf,
  changedBuiltFiles,
  fakeFfmpeg,
  missingFfmpeg,
  trySoundBuild,
} from "@fz/dev/sounds";
import {
  SR,
  type Signal,
  cents,
  centsOf,
  loudness,
  measure,
  osc,
  resample,
  spectrum,
  wav,
} from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import {
  LADDERED,
  LADDER_CENTS,
  type LadderedSound,
  onRung,
  takesOf,
} from "../src/view/effects/ladder";
import { SOUNDS } from "../src/view/effects/sounds";
import {
  LADDERED_RECIPES,
  RECIPES,
  type Recipe,
  SPRITE_FOLDER,
  finished,
  run,
} from "./build-sounds.mjs";
import type { LadderedRecipe } from "./sounds/ladder.mjs";
import { SOUND_MEASURES, type SoundMeasure } from "./sounds/measures.mjs";

/** Describes a sound by its pinned acoustic measures. */
type Measures = Omit<SoundMeasure, "when">;

/** How long each frame a sound's spectrum is read over is, in samples. */
const FRAME = 1024;

/** How far apart the frames start, in samples. */
const HOP = 256;

/**
 * Returns a sound's power at each frequency up to half the sample rate,
 * summed over Hann-windowed frames from its start.
 *
 * The pinned centers were read this way. `energyShares()` reads a sound in
 * one piece, and would put some of them far from their pins.
 */
function powerOf(x: Signal): Float64Array {
  const power = new Float64Array(FRAME / 2);
  const frame = new Float64Array(FRAME);
  for (let start = 0; start + 64 < x.length; start += HOP) {
    for (let i = 0; i < FRAME; i++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1));
      frame[i] = (x[start + i] ?? 0) * window;
    }
    spectrum(frame).forEach((magnitude, bin) => {
      power[bin] = (power[bin] ?? 0) + magnitude ** 2;
    });
  }
  return power;
}

/** Returns the frequency of a bin of {@link powerOf}'s, in Hz. */
function frequencyOf(bin: number): number {
  return (bin * SR) / FRAME;
}

/** Returns the sum of some numbers. */
function sum(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

/** Returns the share of a sound's energy above 6 kHz, from 0 to 1. */
function aboveSixKhzOf(x: Signal): number {
  const power = powerOf(x);
  return sum(power.filter((_, bin) => frequencyOf(bin) > 6000)) / sum(power);
}

/** Describes a recipe's sound as the spec measures it, beside its pinned measures. */
interface Measured extends Measures {
  readonly name: string;
  /** The share of its energy above 6 kHz, from 0 to 1. */
  readonly aboveSixKhz: number;
  readonly pinned: Measures;
}

/** Describes a recipe's sound, finished. */
interface Finished {
  readonly recipe: Recipe;
  readonly x: Signal;
}

/** Every recipe's sound, finished once for every case. */
const FINISHED: readonly Finished[] = RECIPES.map((recipe) => ({
  recipe,
  x: finished(recipe),
}));

/** The takes of the laddered sounds above the foot, which are checked per rung. */
const TAKES_UP = new Set<string>(
  LADDERED.flatMap((sound) =>
    takesOf(sound)
      .filter(({ rung }) => rung > 0)
      .map((take) => take.sound),
  ),
);

/** Returns a recipe's sound measured, with its pinned measures, or throws for one with none pinned. */
function measured({ recipe, x }: Finished): Measured {
  const pinned = SOUND_MEASURES.get(recipe.name);
  if (pinned === undefined) {
    throw new Error(`No pinned measures for sound "${recipe.name}".`);
  }
  const { peak, rms } = loudness(x);
  const power = powerOf(x);
  return {
    name: recipe.name,
    ms: (x.length / SR) * 1000,
    peak,
    average: rms,
    centroid: sum(power.map((p, bin) => p * frequencyOf(bin))) / sum(power),
    aboveSixKhz: aboveSixKhzOf(x),
    pinned,
  };
}

/** Every base recipe's sound, measured once for every case. */
const MEASURED = FINISHED.filter(
  ({ recipe }) => !TAKES_UP.has(recipe.name),
).map(measured);

/** Describes a laddered sound played on a rung, as the scene plays it, beside the sound made at the rung's own pitch. */
interface Rung {
  readonly sound: string;
  readonly rung: number;
  readonly take: string;
  readonly cents: number;
  /** How long the take lasts at the speed it plays, against the sound made at the rung's own pitch. */
  readonly length: number;
  /** The share of the take's energy above 6 kHz at the speed it plays, from 0 to 1. */
  readonly aboveSixKhz: number;
}

/** Returns a recipe's finished sound, by its name, or throws for a name no recipe has. */
function finishedOf(name: string): Signal {
  const found = FINISHED.find(({ recipe }) => recipe.name === name);
  if (found === undefined) throw new Error(`No recipe makes "${name}".`);
  return found.x;
}

/** Returns how long a take lasts in the shipped sprite, in seconds, or throws for one it doesn't hold. */
function shippedSecondsOf(take: string): number {
  const entry = Object.entries(shipped.spritemap).find(
    ([name]) => name === take,
  );
  if (entry === undefined) throw new Error(`The sprite holds no "${take}".`);
  return entry[1].end - entry[1].start;
}

/** Returns the recipe of a laddered sound, or throws for one none makes. */
function recipeOf(sound: LadderedSound): LadderedRecipe {
  const recipe = LADDERED_RECIPES.find(({ name }) => name === sound);
  if (recipe === undefined) throw new Error(`No recipe makes "${sound}".`);
  return recipe;
}

/** Returns a laddered sound made at a rung, 0 at the foot, at its own pitch, and finished. */
function madeOn(sound: LadderedSound, rung: number): Signal {
  const recipe = recipeOf(sound);
  return finished({ ...recipe, make: () => recipe.makeAt(rung) });
}

/** Every rung of every laddered sound, as the scene plays it. */
const RUNGS: readonly Rung[] = LADDERED.flatMap((sound) =>
  LADDER_CENTS.map((_, rung) => {
    const { sound: take, cents: tuned } = onRung(sound, rung);
    const speed = cents(tuned);
    return {
      sound,
      rung,
      take,
      cents: tuned,
      length:
        shippedSecondsOf(take) / speed / (madeOn(sound, rung).length / SR),
      aboveSixKhz: aboveSixKhzOf(resample(finishedOf(take), speed)),
    };
  }),
);

/** The sprite the recipes make now. */
const SPRITE = builtSpriteOf(
  FINISHED.map(({ recipe, x }) => ({ name: recipe.name, takes: [x] })),
);

/** The most a format of the sprite may weigh, in bytes. */
const SPRITE_BUDGET = 300 * 1024;

describe("the recipes", () => {
  it("are named by the view's sounds, in the order the sprite holds them", () => {
    expect(RECIPES.map(({ name }) => name)).toEqual(SOUNDS);
  });
});

describe("the ladder", () => {
  it("climbs the steps of the key the recipes climb, from C5 to A6", () => {
    expect(LADDER_CENTS).toEqual(
      Array.from({ length: 10 }, (_, step) => centsOf(step)),
    );
  });

  it("makes the sounds the view's ladder names, in its order", () => {
    expect(LADDERED_RECIPES.map(({ name }) => name)).toEqual(LADDERED);
  });

  it.each(LADDERED)(
    "makes each take of %s at the rung the view's ladder holds it at",
    (sound) => {
      const takes = takesOf(sound);

      expect(takes.map((take) => finishedOf(take.sound))).toEqual(
        takes.map(({ rung }) => madeOn(sound, rung)),
      );
    },
  );

  it.each(RUNGS)(
    "plays $sound on rung $rung from $take, $cents cents off, lasting 80% to 125% as long as it does made at the rung's own pitch",
    ({ length }) => {
      expect(length).toBeGreaterThanOrEqual(0.8);
      expect(length).toBeLessThanOrEqual(1.25);
    },
  );

  it.each(RUNGS)(
    "plays $sound on rung $rung from $take with under 1% of its energy above 6 kHz",
    ({ aboveSixKhz }) => {
      expect(aboveSixKhz).toBeLessThan(0.01);
    },
  );
});

describe("the shipped sprite", () => {
  it("holds the view's sounds, by name, in their order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUNDS);
  });

  it("is laid out and encoded from the sprite the recipes make now, to the byte: once a recipe changes, `yarn build:sounds` ships it again", () => {
    expect(changedBuiltFiles(SPRITE, SPRITE_FOLDER)).toEqual([]);
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 300 KB or less",
    (file) => {
      expect(statSync(join(SPRITE_FOLDER, file)).size).toBeLessThanOrEqual(
        SPRITE_BUDGET,
      );
    },
  );
});

describe("each sound, held to its pinned measures", () => {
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
    "$name sits at its pinned average level, within 1.5 dB",
    ({ average, pinned }) => {
      expect(Math.abs(average - pinned.average)).toBeLessThanOrEqual(1.5);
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
    "$name keeps nothing above 6 kHz: under 1% of its energy",
    ({ aboveSixKhz }) => {
      expect(aboveSixKhz).toBeLessThan(0.01);
    },
  );
});

describe("finished", () => {
  // How long a recipe's fade-out is, as it gives it, and in seconds.
  it.each([
    ["12 ms unless its recipe says", {}, 0.012],
    ["as long as its recipe's fade-out", { fadeOut: 0.05 }, 0.05],
  ] as const)(
    "brings a sound to its peak, and keeps %s of its tail once it has died away under -52 dB",
    (_, fading, seconds) => {
      // A tone that falls 200 dB a second.
      const make = (): Signal =>
        osc("sine", 1000, 0.3).map((v, i) => v * 10 ** ((-10 * i) / SR));

      const x = finished({ name: "tone", peak: -6, make, ...fading });

      const kept = Math.round(seconds * SR);
      expect({
        peak: loudness(x).peak,
        lastOverTheFloor: loudness(x.subarray(-kept - 1, -kept)).peak >= -52,
        tail: loudness(x.subarray(-kept)).peak < -52,
      }).toEqual({
        peak: expect.closeTo(-6, 6) as unknown,
        lastOverTheFloor: true,
        tail: true,
      });
    },
  );

  it("centers a sound and fades its ends in and out, so it never clicks", () => {
    // A tone off the middle, as loud at its end as at its start.
    const make = (): Signal => osc("sine", 1000, 1).map((v) => v + 0.5);

    const { edge, dc } = measure(finished({ name: "tone", peak: -6, make }));

    expect({ edge, offTheMiddle: Math.abs(dc) > 0.01 }).toEqual({
      edge: 0,
      offTheMiddle: false,
    });
  });
});

/** A short tone, which a spec builds in place of the game's sounds. */
const TONE: Recipe = {
  name: "tone",
  peak: -10,
  make: () => osc("sine", 500, 0.05),
};

describe("run", () => {
  it("writes each sound, finished, as a WAV named for it, and ships nothing without ffmpeg", async () => {
    const { code, wavs, shipped } = await trySoundBuild(run, [], {
      recipes: [TONE],
      runFfmpeg: missingFfmpeg,
    });

    expect({
      code,
      tone: wavs.get("tone.wav")?.equals(wav(finished(TONE))),
      shipped: shipped.size,
    }).toEqual({ code: 0, tone: true, shipped: 0 });
  });

  it("encodes the sprite with ffmpeg, AAC at 72 kb/s", async () => {
    const { shipped } = await trySoundBuild(run, [], {
      recipes: [TONE],
      runFfmpeg: fakeFfmpeg,
    });

    expect(String(shipped.get("sprite.m4a"))).toContain(" -b:a 72k ");
  });

  it("hands on its command line: asked for the usage, it prints it and writes nothing", async () => {
    const { code, out, wavs } = await trySoundBuild(run, ["--help"], {
      recipes: [TONE],
      runFfmpeg: missingFfmpeg,
    });

    expect({
      code,
      usage: out.join("\n").startsWith("Usage: yarn build:sounds"),
      wavs: wavs.size,
    }).toEqual({ code: 0, usage: true, wavs: 0 });
  });
});
