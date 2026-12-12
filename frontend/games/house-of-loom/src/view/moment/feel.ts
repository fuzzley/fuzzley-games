// The feel: every number the moments are timed, sized and counted by,
// composed from cohesive domain slices under feel/ into one flat numeric
// record, which the view is handed and the debug menu's `createTuning()`
// takes. Nothing in the view reads one from a module, so retuning changes
// numbers, never code. Times are in milliseconds; sizes in the design's
// units, a fuzzball's body 100 across its radius and a room 400 a side;
// turns in degrees; a share of a size as a share.

import { DRESSING_FEEL, type DressingFeel } from "./feel/dressing";
import { EFFECTS_FEEL, type EffectsFeel } from "./feel/effects";
import { FUR_FEEL, type FurFeel } from "./feel/fur";
import { ROOM_FEEL, type RoomFeel } from "./feel/room";
import { VISITS_FEEL, type VisitsFeel } from "./feel/visits";

export type { DressingFeel } from "./feel/dressing";
export type { EffectsFeel } from "./feel/effects";
export type { FurFeel } from "./feel/fur";
export type { RoomFeel } from "./feel/room";
export type { VisitsFeel } from "./feel/visits";

/** Describes the feel of every moment, each number named for its moment, composed as one flat numeric record from its domain slices. */
export type FeelTuning = DressingFeel &
  FurFeel &
  VisitsFeel &
  RoomFeel &
  EffectsFeel;

/** The feel as the design sets it, which the game plays at and the debug menu tunes from. */
export const FEEL: FeelTuning = {
  ...DRESSING_FEEL,
  ...FUR_FEEL,
  ...VISITS_FEEL,
  ...ROOM_FEEL,
  ...EFFECTS_FEEL,
};
