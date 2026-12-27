import { statSync } from "node:fs";
import { join } from "node:path";
import { builtSpriteOf, changedBuiltFiles } from "@fz/dev/sounds";
import {
  SR,
  type Signal,
  amplitudeAt,
  energyShares,
  loudness,
  pitch,
} from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import { SOUNDS, type SoundName, WAKE_SOUNDS } from "../src/view/sounds/sounds";
import { SOUND_BUILD } from "./build-sounds.mjs";
import pinnedMeasures from "./sounds/measures.json";
import type { Recipe } from "./sounds/voices.mjs";

/** Describes a sound by its pinned measures. */
interface Measures {
  /** Its length, in milliseconds. */
  readonly ms: number;
  /** Its loudest sample, in dB below full scale. */
  readonly peak: number;
  /** Its level over its whole length, in dB below full scale. */
  readonly rms: number;
  /** Where its energy centers, in Hz. */
  readonly centroid: number;
}

/** The pinned measures of the game's sounds, by name, which change only at the owner's word, never to let a sound pass. */
const PINNED: ReadonlyMap<string, Measures> = new Map(
  Object.entries(pinnedMeasures),
);

/** Describes a recipe's sound, finished and measured, beside its pinned measures. */
interface Measured extends Measures {
  readonly name: string;
  readonly x: Signal;
  /** The share of its energy from 300 to 5,000 Hz, which a phone's speaker plays, from 0 to 1. */
  readonly phone: number;
  readonly pinned: Measures;
}

/** The sounds that play rarely, the design's: a jolt, the flock near to landing, and a game's start, stops and end. */
const RARE: ReadonlySet<string> = new Set<SoundName>([
  "jolt",
  "low",
  "over",
  "best",
  "start",
  "pause",
  "resume",
]);

/** Returns a recipe's sound, finished and measured, or throws for one with no measures pinned. */
function measured(recipe: Recipe): Measured {
  const pinned = PINNED.get(recipe.name);
  if (pinned === undefined) {
    throw new Error(`No measures are pinned for "${recipe.name}".`);
  }
  const x = SOUND_BUILD.finish(recipe);
  const { peak, rms } = loudness(x);
  const shares = energyShares(x);
  return {
    name: recipe.name,
    x,
    ms: (x.length / SR) * 1000,
    peak,
    rms,
    centroid: shares.centroid,
    phone: shares.between(300, 5000),
    pinned,
  };
}

/** Every recipe's sound, finished and measured once for every case. */
const MEASURED = SOUND_BUILD.recipes.map(measured);

/** Returns a sound, finished and measured, by its name, or throws for one no recipe makes. */
function measuredOf(name: SoundName): Measured {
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

/** The notes a run of wakes climbs, finished and measured. */
const WAKES = WAKE_SOUNDS.map(measuredOf);

/** Returns the note a sound rings loudest, of some notes. */
function loudestNoteOf(x: Signal, notes: readonly string[]): string {
  const heard = notes.map((note) => ({
    note,
    amplitude: amplitudeAt(x, pitch(note)),
  }));
  return heard.reduce((most, each) =>
    each.amplitude > most.amplitude ? each : most,
  ).note;
}

/** Returns a sound's first half and its second. */
function halvesOf(x: Signal): readonly Signal[] {
  const middle = Math.round(x.length / 2);
  return [x.subarray(0, middle), x.subarray(middle)];
}

/** Returns the name of the sound that is the most by a measure. */
function mostBy(measure: "ms" | "rms"): string | undefined {
  return [...MEASURED].sort((a, b) => b[measure] - a[measure])[0]?.name;
}

describe("the recipes", () => {
  it("make every sound of the view's, each once, in the view's order", () => {
    expect(SOUND_BUILD.recipes.map(({ name }) => name)).toEqual(SOUNDS);
  });
});

describe("the shipped sprite", () => {
  it("holds every sound of the view's, by name, in its order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUNDS);
  });

  it("ships the map and the WAV's digest of the sprite the recipes make now, to the byte: once a recipe changes, `yarn build:sounds` ships it again", () => {
    expect(changedBuiltFiles(SPRITE, SOUND_BUILD.spriteFolder)).toEqual([]);
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 250 KB or less",
    (file) => {
      expect(
        statSync(join(SOUND_BUILD.spriteFolder, file)).size,
      ).toBeLessThanOrEqual(SPRITE_BUDGET);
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
});

describe("the notes", () => {
  it("climb the house's key with each wake of a run, which rings its own of the 8 the loudest", () => {
    const key = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];

    expect(WAKES.map(({ x }) => loudestNoteOf(x, key))).toEqual(key);
  });

  it("fall as the game pauses, and rise as it goes on", () => {
    const key = ["C5", "E5"];

    const [pause, resume] = (["pause", "resume"] as const).map((name) =>
      halvesOf(measuredOf(name).x).map((half) => loudestNoteOf(half, key)),
    );

    expect({ pause, resume }).toEqual({
      pause: ["E5", "C5"],
      resume: ["C5", "E5"],
    });
  });
});

describe("the sounds, held to the design's checks", () => {
  it.each(MEASURED)(
    "$name peaks 1 dB under full scale or lower",
    ({ peak }) => {
      expect(peak).toBeLessThanOrEqual(-1);
    },
  );

  it("are loudest in the jolt, a rare one", () => {
    expect(mostBy("rms")).toBe("jolt");
  });

  it.each(WAKES)(
    "play a spark, which is heard all the time, at least 6 dB under $name",
    ({ rms }) => {
      expect(rms - measuredOf("spark").rms).toBeGreaterThanOrEqual(6);
    },
  );

  it.each(WAKES.slice(1))(
    "play $name as loud as the first wake, within 2 dB",
    ({ rms }) => {
      expect(Math.abs(rms - measuredOf("wake-1").rms)).toBeLessThanOrEqual(2);
    },
  );

  it.each(MEASURED)(
    "$name keeps at least half its energy from 300 to 5,000 Hz, which a phone's speaker plays",
    ({ phone }) => {
      expect(phone).toBeGreaterThanOrEqual(0.5);
    },
  );

  it.each(MEASURED.filter(({ name }) => !RARE.has(name)))(
    "$name, which plays more than rarely, lasts half a second at the most",
    ({ ms }) => {
      expect(ms).toBeLessThanOrEqual(500);
    },
  );

  it("are longest at the end of a game, under 2 seconds", () => {
    expect(mostBy("ms")).toBe("over");
    expect(measuredOf("over").ms).toBeLessThan(2000);
  });
});
