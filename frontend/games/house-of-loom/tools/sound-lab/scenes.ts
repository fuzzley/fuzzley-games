// The sound lab's scenes: the design's reels (docs/archive/fuzz-dress-up/sound/
// make-sounds.mjs, heard in docs/archive/fuzz-dress-up/sound/reels/), each
// played from the game's sprite and the same moments on the design's take
// beside them.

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

/** The design's reels, in the design's order. */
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
    reel: "a-request",
    name: "A request",
    what: "A visitor rung in at the door and hopping in, its 3 wishes granted around a thing it won't wear, the look shown off, the 3 stars lit, a gift, and goodbye.",
    steps: [
      [0.2, "bell"],
      [1.0, "hello"],
      [1.8, "hat-on"],
      [1.92, "wish-1"],
      [2.8, "neck-on"],
      [2.92, "wish-2"],
      [3.8, "face-on"],
      [3.9, "dislike"],
      [4.5, "face-off"],
      [5.2, "cling"],
      [5.3, "wish-3"],
      [5.75, "perfect"],
      [6.7, "ta-da"],
      [7.75, "star-1"],
      [8.1, "star-2"],
      [8.45, "star-3"],
      [9.2, "gift"],
      [10.3, "goodbye"],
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
    reel: "decorating-a-room",
    name: "Decorating a room",
    what: "A room entered, its walls painted, a floor, a rug, a window and a thing on the wall, furniture set down twice, a thing from the ceiling, and the loom weaving a gift.",
    steps: [
      [0.3, "door"],
      [1.1, "paint"],
      [1.9, "floor-on"],
      [2.7, "rug-on"],
      [3.6, "window-on"],
      [4.4, "hang"],
      [5.1, "place"],
      [5.7, "place", 2],
      [6.5, "above-on"],
      [7.5, "loom"],
      [8.3, "gift"],
    ],
  },
  {
    reel: "a-room-answers",
    name: "A room answers",
    what: "A tap on each kind of room thing: a lamp, cloth, glass, a plant, creaky wood, a padded thing, a clock, a chandelier, stars, a bathtub, a stove and the loom.",
    steps: [
      [0.3, "answer-click"],
      [1.05, "answer-swish"],
      [1.8, "answer-tink"],
      [2.5, "answer-rustle"],
      [3.25, "answer-creak"],
      [4.0, "answer-boing"],
      [4.75, "answer-tick"],
      [5.6, "answer-tinkle"],
      [6.35, "answer-twinkle"],
      [7.2, "answer-splash"],
      [7.95, "answer-whistle"],
      [8.7, "answer-clack"],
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
