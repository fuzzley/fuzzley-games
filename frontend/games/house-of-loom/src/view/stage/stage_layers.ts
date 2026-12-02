// The stage's layers, back to front, as the design draws them: its stage
// (look.mjs's stageSvg()), the fuzzball and what it wears (its dollSvg()),
// then the flash and a thing in the air over it all (the sketch's screen).
// The picture's drawing and the scene's layers each take this one order.

/** Every layer of the stage, back to front. */
export const STAGE_LAYERS = [
  // The backdrop, or a room's spots back to front.
  "behind",
  // What flies from a room's thing, over the room and behind the fuzzball.
  "roomEffects",
  // The fuzzball's shadow on its ground.
  "shadow",
  // A seat's part behind the fuzzball.
  "seatBehind",
  // A neck thing's part behind the fur, as a cape's.
  "neckBehind",
  "fur",
  "neck",
  "eyes",
  "face",
  "glasses",
  "hat",
  "clingers",
  // The sparks about Frizzy fur.
  "sparks",
  // A seat's part in front of the fuzzball.
  "seat",
  // The look a new dye or pattern soaks up as, over the one before.
  "soak",
  // What flies from the fuzzball: fluff, a ring, crackle.
  "effects",
  // A picture's flash.
  "flash",
  // A thing in the air.
  "flying",
] as const satisfies readonly string[];

/** A layer of the stage, such as "glasses". */
export type StageLayer = (typeof STAGE_LAYERS)[number];
