// What plays each sound of the game's sprite, as the sound lab shows it.

import type { SoundName } from "../../src/view/sounds/sounds";

/** What plays each sound of the sprite in the game, by its name. */
export const PLAYS: Readonly<Record<SoundName, string>> = {
  spark: "A spark sent up",
  "wake-1": "A sleeper waking, the first of a run",
  "wake-2": "The second wake of a run, each soon after the one before",
  "wake-3": "The third wake of a run",
  "wake-4": "The fourth wake of a run",
  "wake-5": "The fifth wake of a run",
  "wake-6": "The sixth wake of a run",
  "wake-7": "The seventh wake of a run",
  "wake-8": "The eighth wake of a run, and each after it",
  stir: "A spark reaching a sleeper that takes another to wake",
  yawn: "A yawn setting out",
  pop: "A spark popping a yawn",
  drowsy: "A yawn or a tumbler making you drowsy",
  wide: "You, wide awake again",
  rock: "A sleeper starting to rock in the flock",
  roll: "A sleeper rolling out of the flock",
  land: "A tumbler landing on the rug",
  push: "You starting to push a sleeper on the rug",
  ready: "Your static filling",
  jolt: "A jolt",
  wave: "A new flock coming in, any but the first",
  cleared: "A wave cleared",
  low: "The flock coming near to landing, once for each flock",
  over: "The flock landing, which ends the game",
  best: "A game ending with a new best",
  start: "A game starting",
  pause: "The game pausing",
  resume: "The game going on",
  button: "A button pressed on a card or in the settings",
};
