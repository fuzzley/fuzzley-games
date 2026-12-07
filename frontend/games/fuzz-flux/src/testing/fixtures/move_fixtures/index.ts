// Moves played by hand: every domain fixture composed into one lookup for full-suite specs.

import { BASIC_MOVES } from "./basic";
import { ELEMENT_MOVES } from "./elements";
import type { MoveFixture } from "./shared";
import { SPECIAL_MOVES } from "./specials";
import { STORYBOARD_MOVES } from "./storyboards";

export { ENCORE_FIXTURE } from "./encore";
export type { EncoreFixture, MoveFixture } from "./shared";

/** Each move played by hand, by the event it shows. */
export const MOVE_FIXTURES = {
  ...BASIC_MOVES,
  ...SPECIAL_MOVES,
  ...ELEMENT_MOVES,
  ...STORYBOARD_MOVES,
} as const satisfies Readonly<Record<string, MoveFixture>>;
