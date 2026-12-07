// The feel: every number the design gives a move's motion, its effects and
// their limits, the sounds' gaps as its sketch gives them, every other
// number its sketch plays a move by, the numbers its sketch plays the board
// by between moves and the hand its page shows a level's first move with,
// the count of moves left at which the bar warns, and the numbers its sound
// script plays a bunch's chord by, as one record of numbers, which the view
// is handed and the debug menu's `createTuning()` takes. Nothing in the view
// reads one from a module, so retuning changes numbers, never code. Times
// are in milliseconds; lengths in squares, but a brick's cushion's height,
// in the design's units as its art draws it; shakes in pixels across their
// whole width; and a sound's volume 1 at its own loudness.

import {
  DESIGN_MOTION_FEEL,
  type DesignMotionFeel,
} from "./feel/design_motion";
import {
  LIMITS_AND_PACE_FEEL,
  type LimitsAndPaceFeel,
} from "./feel/limits_and_pace";
import { WAVE_DETAILS_FEEL, type WaveDetailsFeel } from "./feel/wave_details";
import { SPECIALS_FEEL, type SpecialsFeel } from "./feel/specials";
import { ELEMENTS_FEEL, type ElementsFeel } from "./feel/elements";
import {
  AFTER_AND_AUDIO_FEEL,
  type AfterAndAudioFeel,
} from "./feel/after_and_audio";
import {
  IDLE_AND_CHORDS_FEEL,
  type IdleAndChordsFeel,
} from "./feel/idle_and_chords";

/** Describes the feel of a move, each number named for its moment. */
export interface FeelTuning
  extends
    DesignMotionFeel,
    LimitsAndPaceFeel,
    WaveDetailsFeel,
    SpecialsFeel,
    ElementsFeel,
    AfterAndAudioFeel,
    IdleAndChordsFeel {}

/** The feel as the design sets it, which the game plays at and the debug menu tunes from. */
export const FEEL: FeelTuning = {
  ...DESIGN_MOTION_FEEL,
  ...LIMITS_AND_PACE_FEEL,
  ...WAVE_DETAILS_FEEL,
  ...SPECIALS_FEEL,
  ...ELEMENTS_FEEL,
  ...AFTER_AND_AUDIO_FEEL,
  ...IDLE_AND_CHORDS_FEEL,
};
