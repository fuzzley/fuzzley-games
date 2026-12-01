// A gust's sweep, to its sound, as it sets in: the sound of the gust,
// whose lines of wind `sweep.ts` plays with it.

import type { Gust } from "../../../rules/move/record";
import type { AfterPlay } from "../after_waves";
import { type Part, cue } from "../part";

/** Returns the sound of a gust's sweep setting in. */
export function gustSound(_gust: Gust, play: AfterPlay): readonly Part[] {
  return [cue("gust", play.atMs)];
}
