// The sound lab's scenes: the design's reels (docs/fuzz-dress-up/sound/
// make-sounds.mjs, heard in docs/fuzz-dress-up/sound/reels/) of the sounds
// the game makes, each played from the game's sprite and the same moments
// on the design's take beside them.

import type { LabCue, LabScene } from "@fz/dev/sound-lab-page";
import type { SoundName } from "../../src/view/sounds/sounds";

/**
 * A sound a reel plays, as the design's make-sounds.mjs writes one: when,
 * in seconds from the reel's start, which, and how many semitones it is
 * raised.
 */
type Step = readonly [at: number, sound: SoundName, semitones?: number];

/** Describes one of the design's reels. */
export interface Reel {
  /** Its name in the design's make-sounds.mjs, and its file's in reels/. */
  readonly reel: string;
  readonly name: string;
  /** What happens in it, in a sentence. */
  readonly what: string;
  readonly steps: readonly Step[];
}

/** The design's reels of the sounds the game makes, in the design's order. */
export const REELS: readonly Reel[] = [
  {
    reel: "getting-dressed",
    name: "Getting dressed",
    what: "A thing picked up, then a hat, glasses and a scarf going on, 3 clingers climbing the scale, and a seat.",
    steps: [
      [0.3, "lift"],
      [0.8, "hat-on"],
      [1.6, "glasses-on"],
      [2.4, "neck-on"],
      [3.2, "cling"],
      [3.6, "cling", 2],
      [4.0, "cling", 4],
      [4.8, "seat-on"],
    ],
  },
  {
    reel: "the-fur",
    name: "The fur",
    what: "A cut, a dye and a pattern, the static rising to Soft, Fluffy and Frizzy, and calmed one level at a time.",
    steps: [
      [0.3, "cut"],
      [1.1, "dye"],
      [1.9, "pattern"],
      [2.9, "charge-1"],
      [3.6, "charge-2"],
      [4.3, "charge-3"],
      [5.3, "calm"],
      [5.9, "calm"],
      [6.5, "calm"],
    ],
  },
  {
    reel: "hold-to-charge",
    name: "Hold to charge",
    what: "A finger held on the fuzzball, the static rising a level at a time under it, then idle sparks.",
    steps: [
      [0.3, "charging"],
      [0.72, "charge-1"],
      [1.14, "charge-2"],
      [1.56, "charge-3"],
      [2.5, "spark"],
      [2.95, "spark"],
      [3.15, "spark"],
      [3.8, "spark"],
      [4.4, "spark"],
    ],
  },
  {
    reel: "a-picture",
    name: "A picture",
    what: "The scene changed, a picture taken and sliding out, and the look kept in the album.",
    steps: [
      [0.4, "backdrop"],
      [1.7, "shutter"],
      [2.05, "print"],
      [3.4, "save"],
    ],
  },
  {
    reel: "surprise-and-undo",
    name: "Surprise and undo",
    what: "Surprise me, undone twice, then everything coming off.",
    steps: [
      [0.3, "surprise"],
      [1.4, "undo"],
      [2.1, "undo"],
      [3.3, "restart"],
    ],
  },
  {
    reel: "on-and-off",
    name: "On and off",
    what: "A thing put on each slot and taken off again, each slot on its note.",
    steps: [
      [0.3, "hat-on"],
      [0.9, "hat-off"],
      [1.7, "glasses-on"],
      [2.3, "glasses-off"],
      [3.1, "neck-on"],
      [3.7, "neck-off"],
      [4.5, "face-on"],
      [5.0, "face-off"],
      [5.8, "cling"],
      [6.3, "cling-off"],
      [7.1, "seat-on"],
      [7.7, "seat-off"],
    ],
  },
  {
    reel: "the-wish-ladder",
    name: "The wish ladder",
    what: "The 3 wishes granted up the ladder, all 3 granted, then one undone.",
    steps: [
      [0.3, "wish-1"],
      [1.1, "wish-2"],
      [1.9, "wish-3"],
      [2.35, "perfect"],
      [3.5, "wish-off"],
    ],
  },
];

/** Returns a reel's steps as the lab plays them, each raise in cents. */
function cuesOf(steps: readonly Step[]): LabCue<SoundName>[] {
  return steps.map(([at, sound, semitones]) =>
    semitones === undefined
      ? { at, sound }
      : { at, sound, detune: 100 * semitones },
  );
}

/** The lab's scenes, each played from the game's sprite and from the design's take. */
export const SCENES: readonly LabScene<SoundName, SoundName>[] = REELS.map(
  ({ name, what, steps }) => ({
    name,
    what,
    cues: cuesOf(steps),
    before: cuesOf(steps),
  }),
);
