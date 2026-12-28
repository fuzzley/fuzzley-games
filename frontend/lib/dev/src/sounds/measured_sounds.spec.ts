import { SR, type Signal, gain, osc } from "../synth/synth_signal.ts";
import {
  type SoundMeasures,
  measuredSounds,
  soundNamed,
} from "./measured_sounds.ts";
import type { SoundBuild, SoundRecipe } from "./sounds.ts";

/** Describes a tone to make: a sine, before the build finishes it. */
interface Tone extends SoundRecipe {
  readonly hz: number;
  readonly seconds: number;
}

/** A build of two tones, which it finishes at half their strength for half their length, then silent. */
const BUILD: Pick<SoundBuild<Tone>, "recipes" | "finish"> = {
  recipes: [
    { name: "high", hz: 1000, seconds: 0.5 },
    { name: "low", hz: 250, seconds: 0.25 },
  ],
  finish: ({ hz, seconds }): Signal =>
    gain(osc("sine", hz, seconds), (t) => (t < seconds / 2 ? 0.5 : 0)),
};

/** Measures pinned of a sound, which nothing here reads. */
const PIN: SoundMeasures = { ms: 1, peak: 2, rms: 3, centroid: 4 };

describe("measuredSounds", () => {
  it("measures each recipe's sound, as the build finishes it, in the recipes' order", () => {
    const sounds = measuredSounds(BUILD, { low: PIN, high: PIN });

    expect(
      sounds.map(({ name, x, ms, peak, rms, centroid }) => ({
        name,
        samples: x.length,
        ms,
        peak: Math.round(peak),
        rms: Math.round(rms),
        centroid: Math.round(centroid / 10) * 10,
      })),
    ).toEqual([
      {
        name: "high",
        samples: SR / 2,
        ms: 500,
        peak: -6,
        rms: -12,
        centroid: 1000,
      },
      {
        name: "low",
        samples: SR / 4,
        ms: 250,
        peak: -6,
        rms: -12,
        centroid: 250,
      },
    ]);
  });

  it("reads where each sound's energy lies", () => {
    const sounds = measuredSounds(BUILD, { low: PIN, high: PIN });

    expect(sounds.map(({ shares }) => shares.over(500) > 0.5)).toEqual([
      true,
      false,
    ]);
  });

  it("puts what is pinned of a sound beside it, whatever else is pinned with it", () => {
    const high = { ...PIN, hum: 0.5 };
    const low = { ...PIN, hum: 0.25 };

    const sounds = measuredSounds(BUILD, { low, high });

    expect(sounds.map(({ pinned }) => pinned)).toEqual([high, low]);
  });

  it.each(["low", "toString"])(
    "throws, naming it, for a sound with no measures pinned: %s",
    (name) => {
      const build = { ...BUILD, recipes: [{ name, hz: 250, seconds: 0.1 }] };

      expect(() => measuredSounds(build, { high: PIN })).toThrow(
        `No measures are pinned for "${name}".`,
      );
    },
  );
});

describe("soundNamed", () => {
  const SOUNDS = [{ name: "high" }, { name: "low" }];

  it("finds the sound that has the name", () => {
    expect(soundNamed(SOUNDS, "low")).toBe(SOUNDS[1]);
  });

  it("throws, naming it, where no sound has the name", () => {
    expect(() => soundNamed(SOUNDS, "middle")).toThrow('No sound "middle".');
  });
});
