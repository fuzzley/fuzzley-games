/** The notes a run of wakes climbs, lowest first: each a sound of its own, since one raised in pitch would be shorter too. */
export const WAKE_SOUNDS = [
  "wake-1",
  "wake-2",
  "wake-3",
  "wake-4",
  "wake-5",
  "wake-6",
  "wake-7",
  "wake-8",
] as const satisfies readonly string[];

/** Every sound of the game's sprite, by its name, which the sprite's map holds every one of. */
export const SOUNDS = [
  // Played by the scene, for what happens on the field.
  "spark",
  ...WAKE_SOUNDS,
  "stir",
  "yawn",
  "pop",
  "drowsy",
  "wide",
  "rock",
  "roll",
  "land",
  "push",
  "ready",
  "jolt",
  "wave",
  "cleared",
  "low",
  "over",
  // Asked for by the shell.
  "best",
  "start",
  "pause",
  "resume",
  "button",
] as const satisfies readonly string[];

/** Names a sound of the game's sprite, such as "wake-1". */
export type SoundName = (typeof SOUNDS)[number];
