// What plays each sound of the game's sprite, as the sound lab shows it.

import type { SoundName } from "../../src/view/sounds/sounds";

/** What plays each sound of the sprite in the game, by its name. */
export const PLAYS: Readonly<Record<SoundName, string>> = {
  move: "A move one column left or right",
  step: "A move down one row",
  turn: "A turn",
  squeeze: "A turn that has to squeeze past a wall or the pile",
  refuse: "A move or a turn with no room",
  drop: "A clump dropped onto the pile",
  land: "A clump or a falling group coming to rest on its own",
  pocket: "A clump tucked into the pocket or swapped out of it",
  "row-1": "One row clearing, a step higher for each wave of a chain before it",
  "row-2":
    "Two rows clearing, a step higher for each wave of a chain before it",
  "row-3":
    "Three rows clearing, a step higher for each wave of a chain before it",
  "row-4":
    "Four rows clearing, a step higher for each wave of a chain before it",
  crackle: "Static running along a full row",
  hop: "Each fuzzball of a cleared row hopping off, a step higher than the one before",
  chain: "A fall filling another row",
  level: "The level going up",
  arrive: "The level going up with new shapes",
  "static-full": "The meter filling, a Shake ready",
  shake: "A Shake",
  tumble: "Each fuzzball tumbling into a hole in a Shake",
  worry: "The pile coming near the rim",
  relief: "The pile getting clear of the rim again",
  over: "The game ending",
  best: "A game ending with a new best",
  start: "A game starting",
  pause: "The game pausing",
  resume: "The game resuming, before the 3, 2, 1",
  count: "Each of the 3, 2, 1 before play resumes",
  button: "A button on a card",
};
