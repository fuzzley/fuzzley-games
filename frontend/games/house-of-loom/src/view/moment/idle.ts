// A fuzzball at rest, as the sketch's idle() plays it between moments: it
// breathes, blinks and now and then glances aside, each a function of the
// room's clock, so a frame at rest is a time like a moment's. With Less
// motion its breath stops, and it still blinks and glances.

import type { FeelTuning } from "./feel";
import type { Motion } from "./less_motion";
import type { MomentFrame } from "./moment";

/**
 * Writes how a fuzzball at rest breathes, blinks and glances at a time on
 * the room's clock, in milliseconds, in a motion, into a frame's records,
 * and returns them: its body's squash, its face and its gaze, the rest of
 * the frame standing as the last moment left it, at rest.
 */
export function idleAt(
  ms: number,
  feel: FeelTuning,
  motion: Motion,
  into: MomentFrame,
): MomentFrame {
  const since = ms % feel.blinkEveryMs;
  const glance =
    Math.floor(ms / feel.blinkEveryMs) % feel.glanceEvery === feel.glanceIn &&
    since > feel.glanceFromMs &&
    since < feel.glanceUntilMs;
  into.body.squash =
    motion === "less"
      ? 1
      : 1 + feel.breathSquash * Math.sin((2 * Math.PI * ms) / feel.breathMs);
  into.face =
    since > feel.blinkAfterMs && since < feel.blinkAfterMs + feel.blinkMs
      ? "blink"
      : "rest";
  into.gazeX = glance ? feel.glanceX : 0;
  into.gazeY = glance ? feel.glanceY : 0;
  return into;
}
