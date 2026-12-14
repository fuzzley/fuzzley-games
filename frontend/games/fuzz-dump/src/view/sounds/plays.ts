// Which sound the scene plays for each event of the play and each sound cue
// of a moment's timeline, and how far up its ladder a cue raises it. When
// each plays is not decided here: an event's time is the clock's, and a
// cue's the timeline's.

import { CHAIN_CENTS, ladderCentsOf } from "@fz/core/note_ladder";
import type { PlayEvent } from "../../rules/play/events";
import type { SoundCue } from "../timeline/timeline";
import type { SoundName } from "./sounds";

/** Describes a sound as the scene plays it: which, and raised how far, in cents. */
export interface SoundPlay {
  readonly sound: SoundName;
  readonly cents: number;
}

/**
 * The steps of the key a cue climbs, in cents above its own pitch, unless
 * it is a row's: C, D, E, G, A, C, D and E, as the design's hops climb a
 * row. They are the sound kit's steps of the key (`@fz/dev/synth`'s
 * `centsOf()`), written out, since the game imports nothing of `@fz/dev`.
 */
const KEY_CENTS = [
  0, 200, 400, 700, 900, 1200, 1400, 1600,
] as const satisfies readonly number[];

/**
 * The rows' sounds, which climb the chain's ladder, the house's
 * `CHAIN_CENTS`, so a later wave of a chain plays its rows a step higher.
 */
const ON_THE_CHAINS_LADDER: ReadonlySet<SoundName> = new Set<SoundName>([
  "row-1",
  "row-2",
  "row-3",
  "row-4",
]);

/** Returns the sound the scene plays for an event of the play, or null for one it plays none for. */
export function soundOfEvent(event: PlayEvent): SoundName | null {
  switch (event.type) {
    // A clump coming in makes no sound of its own: one out of the pocket
    // comes with the pocket's.
    case "arrived":
      return null;
    case "moved":
      return "move";
    case "turned":
      return event.nudge.x === 0 && event.nudge.y === 0 ? "turn" : "squeeze";
    case "refused":
      return "refuse";
    // A fall the clump makes by itself plays none, so only the player's
    // own moves down step.
    case "stepped":
      return event.byItself ? null : "step";
    case "rested":
      return event.record.dropped > 0 ? "drop" : "land";
    case "shook":
      return "shake";
    case "pocketed":
      return "pocket";
    case "meterFull":
      return "static-full";
    case "level":
      return event.newShapes ? "arrive" : "level";
    case "nearRim":
      return event.near ? "worry" : "relief";
    case "over":
      return "over";
  }
}

/**
 * Returns how the scene plays a sound cue of a moment: its sound, raised
 * up its ladder to the cue's rung, a row's the chain's and any other's the
 * key's steps, and at its own pitch for a cue with no rung.
 */
export function playOfCue({ sound, rung = 1 }: SoundCue): SoundPlay {
  const ladder = ON_THE_CHAINS_LADDER.has(sound) ? CHAIN_CENTS : KEY_CENTS;
  return { sound, cents: ladderCentsOf(rung, ladder) };
}
