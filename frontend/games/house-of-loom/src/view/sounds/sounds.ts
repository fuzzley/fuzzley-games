// The design's 74 sounds by name, in the order its sprite holds them, so the
// art, the moments, the scene and the sound script can't disagree on one.

/** Every sound, in the order the design's sprite holds them. */
export const SOUND_NAMES = [
  "tab",
  "button",
  "page",
  "undo",
  "restart",
  // A tile lifted to drag it (C21), which nothing cues until the drag is built.
  "lift",
  "miss",
  "hat-on",
  "hat-off",
  "glasses-on",
  "glasses-off",
  "neck-on",
  "neck-off",
  "face-on",
  "face-off",
  "cling",
  "cling-off",
  "seat-on",
  "seat-off",
  "backdrop",
  "cut",
  "dye",
  "pattern",
  "charge-1",
  "charge-2",
  "charge-3",
  "calm",
  "charging",
  "spark",
  "hop",
  "wish-1",
  "wish-2",
  "wish-3",
  "wish-off",
  "dislike",
  "perfect",
  "bell",
  "hello",
  "ta-da",
  "star-1",
  "star-2",
  "star-3",
  "no-star",
  "gift",
  "goodbye",
  "shutter",
  "print",
  "save",
  "delete",
  "surprise",
  "house",
  "door",
  "paint",
  "floor-on",
  "rug-on",
  "rug-off",
  "window-on",
  "hang",
  "above-on",
  "place",
  "place-off",
  "loom",
  "answer-swish",
  "answer-tink",
  "answer-tinkle",
  "answer-twinkle",
  "answer-tick",
  "answer-creak",
  "answer-boing",
  "answer-rustle",
  "answer-click",
  "answer-splash",
  "answer-whistle",
  "answer-clack",
] as const satisfies readonly string[];

/** A sound, such as "hat-on". */
export type SoundName = (typeof SOUND_NAMES)[number];

/** A sound a press of the page's own makes, beside the moment playing, as the design's act() cues it: a page of the shelf turned, or a button, such as Sound. */
export type PressSound = Extract<SoundName, "page" | "button">;

/** The sounds that play while they are held, from a moment's cue to play them until its cue to stop, or the next moment: the charging that rises for as long as a finger stays on the fuzzball, with no ending of its own. */
export const HELD_SOUNDS = ["charging"] as const satisfies readonly SoundName[];

/** A sound that plays while it is held, such as "charging". */
export type HeldSound = (typeof HELD_SOUNDS)[number];
