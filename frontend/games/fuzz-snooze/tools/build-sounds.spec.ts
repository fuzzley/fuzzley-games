import { SR, type Signal, energyShares, loudness } from "@fz/dev/synth";
import { SOUNDS, type SoundName, WAKE_SOUNDS } from "../src/view/sounds/sounds";
import { SOUND_BUILD } from "./build-sounds.mjs";
import type { Recipe } from "./sounds/voices.mjs";

/** Describes a recipe's sound, finished and measured. */
interface Measured {
  readonly name: string;
  /** Its length, in milliseconds. */
  readonly ms: number;
  /** Its loudest sample, in dB below full scale. */
  readonly peak: number;
  /** Its level over its whole length, in dB below full scale. */
  readonly rms: number;
  /** The share of its energy from 300 to 5,000 Hz, which a phone's speaker plays, from 0 to 1. */
  readonly phone: number;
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

/** Returns a recipe's sound, finished and measured. */
function measured(recipe: Recipe): Measured {
  const x: Signal = SOUND_BUILD.finish(recipe);
  const { peak, rms } = loudness(x);
  return {
    name: recipe.name,
    ms: (x.length / SR) * 1000,
    peak,
    rms,
    phone: energyShares(x).between(300, 5000),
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

/** The notes a run of wakes climbs, finished and measured. */
const WAKES = WAKE_SOUNDS.map(measuredOf);

/** Returns the name of the sound that is the most by a measure. */
function mostBy(measure: "ms" | "rms"): string | undefined {
  return [...MEASURED].sort((a, b) => b[measure] - a[measure])[0]?.name;
}

describe("the recipes", () => {
  it("make every sound of the view's, each once, in the view's order", () => {
    expect(SOUND_BUILD.recipes.map(({ name }) => name)).toEqual(SOUNDS);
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
