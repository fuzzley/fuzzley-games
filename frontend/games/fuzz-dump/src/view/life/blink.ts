import { isMidBlink } from "@fz/core/motion";
import type { Feel } from "../timeline/feel";
import type { PlayMs } from "../timeline/play_ms";
import type { LifeFeel } from "./life_feel";
import type { LifeMemory } from "./moods";

/**
 * Returns whether a fuzzball at rest, by its id, is in a blink at a time of
 * play: one of those its id and the time choose, by the view's feel's
 * timing, or the one it gives a while after it lands, with its clump or at
 * the end of a fall.
 */
export function isBlinking(
  id: number,
  memory: LifeMemory,
  now: PlayMs,
  feel: Feel,
  life: LifeFeel,
): boolean {
  if (isMidBlink(id, now, feel.blink)) return true;
  const landed = memory.wokeAt.get(id);
  if (landed === undefined) return false;
  const shutAt = landed + life.landingBlinkMs;
  return now >= shutAt && now < shutAt + feel.blink.blinkMs;
}
