/**
 * Every sound of the game's sprite, by its name, which the sprite's map
 * holds every one of.
 */
export const SOUNDS = [
  "move",
  "step",
  "turn",
  "squeeze",
  "refuse",
  "drop",
  "land",
  "pocket",
  "row-1",
  "row-2",
  "row-3",
  "row-4",
  "crackle",
  "hop",
  "chain",
  "level",
  "arrive",
  "static-full",
  "shake",
  "tumble",
  "worry",
  "relief",
  "over",
  "best",
  "start",
  "pause",
  "resume",
  "count",
  "button",
] as const satisfies readonly string[];

/** A sound of the game's sprite, such as "crackle". */
export type SoundName = (typeof SOUNDS)[number];
