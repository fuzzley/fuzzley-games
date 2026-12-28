// What a game's spec holds its sound build to: each recipe's sound, finished
// as the build finishes it and measured, beside the measures the game pins
// of it.

import {
  type EnergyShares,
  energyShares,
  loudness,
} from "../synth/synth_measure.ts";
import { SR, type Signal } from "../synth/synth_signal.ts";
import type { SoundBuild, SoundRecipe } from "./sounds.ts";

/** Describes a sound by the measures a game pins of it. */
export interface SoundMeasures {
  /** Its length, in milliseconds. */
  readonly ms: number;
  /** Its loudest sample, in dB below full scale. */
  readonly peak: number;
  /** Its level over its whole length, in dB below full scale. */
  readonly rms: number;
  /** Where its energy centers, in Hz, as {@link energyShares} reads it. */
  readonly centroid: number;
}

/** Describes a build's sound, finished and measured, beside what its game pins of it. */
export interface MeasuredSound<
  Pinned extends SoundMeasures = SoundMeasures,
> extends SoundMeasures {
  readonly name: string;
  readonly x: Signal;
  /** Where its energy lies. */
  readonly shares: EnergyShares;
  readonly pinned: Pinned;
}

/**
 * Returns the sound each of a build's recipes makes, finished and measured,
 * in the recipes' order, or throws for one its game pins no measures of.
 */
export function measuredSounds<
  Recipe extends SoundRecipe,
  Pinned extends SoundMeasures,
>(
  { recipes, finish }: Pick<SoundBuild<Recipe>, "recipes" | "finish">,
  pinned: Readonly<Record<string, Pinned>>,
): readonly MeasuredSound<Pinned>[] {
  const pins = new Map(Object.entries(pinned));
  return recipes.map((recipe) => {
    const { name } = recipe;
    const pin = pins.get(name);
    if (!pin) throw new Error(`No measures are pinned for "${name}".`);
    const x = finish(recipe);
    const { peak, rms } = loudness(x);
    const shares = energyShares(x);
    return {
      name,
      x,
      ms: (x.length / SR) * 1000,
      peak,
      rms,
      centroid: shares.centroid,
      shares,
      pinned: pin,
    };
  });
}

/** Returns the sound that has a name, or throws where none has. */
export function soundNamed<Sound extends { readonly name: string }>(
  sounds: readonly Sound[],
  name: string,
): Sound {
  const sound = sounds.find((each) => each.name === name);
  if (!sound) throw new Error(`No sound "${name}".`);
  return sound;
}
