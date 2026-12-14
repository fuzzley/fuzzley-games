// The clump in play's own short motions (C5), which are no timeline: it
// glides to each square it moves to, a new one glides in from above, a
// turn shrinks it and lets it spring back, a squeeze narrows it and lets it
// go, and while it settles on the pile it breathes. Each is worked out from
// what its latest events left and the time of play, alike at any frame
// rate. Its landing is the rest's timeline's, which squashes the fuzzballs
// it left in the tray.

import { SHARED_EASE } from "@fz/core/easing";
import { lerp } from "@fz/core/math";
import type { Shift } from "@fz/core/motion";
import type { PlayEvent } from "../../rules/play/events";
import type { Feel } from "./feel";
import { type PlayMs, playMsOf } from "./play_ms";

/** Describes what the clump's own motions keep of its events, which `rememberClump()` writes as each comes. */
export interface ClumpMemory {
  /** How far off its squares the clump was drawn at `glidedAt`, in squares, from where it glides home. */
  readonly glide: Shift;
  glidedAt: PlayMs;
  /** When it last turned, or null for not since it came in. */
  turnedAt: PlayMs | null;
  /** When a turn last squeezed it over to find room, or null for not since it came in. */
  squeezedAt: PlayMs | null;
}

/**
 * Describes how each fuzzball of the clump in play is drawn: how far off
 * its square, in squares, and its scale; a record the scene keeps and
 * `clumpLookAt()` writes into, so a frame makes none.
 */
export interface ClumpLook {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}

/** Returns a memory of no clump, as a game begins. */
export function createClumpMemory(): ClumpMemory {
  return {
    glide: { x: 0, y: 0 },
    glidedAt: playMsOf(0),
    turnedAt: null,
    squeezedAt: null,
  };
}

/**
 * Keeps in the memory what the clump's own motions need of an event that
 * came at a time of play: a clump coming in, moving, falling a row or
 * turning.
 */
export function rememberClump(
  memory: ClumpMemory,
  event: PlayEvent,
  now: PlayMs,
  feel: Feel,
): void {
  switch (event.type) {
    case "arrived":
      memory.glide.x = 0;
      memory.glide.y = -feel.enterFromSquares;
      memory.glidedAt = now;
      memory.turnedAt = null;
      memory.squeezedAt = null;
      return;
    case "moved":
      glideBy(memory, -event.by, 0, now, feel);
      return;
    case "stepped":
      glideBy(memory, 0, -1, now, feel);
      return;
    case "turned": {
      memory.turnedAt = now;
      const { x, y } = event.nudge;
      if (x !== 0 || y !== 0) {
        memory.squeezedAt = now;
        glideBy(memory, -x, -y, now, feel);
      }
      return;
    }
    case "refused":
    case "rested":
    case "shook":
    case "pocketed":
    case "meterFull":
    case "level":
    case "nearRim":
    case "over":
      return;
  }
}

/**
 * Writes how the clump in play is drawn at a time of play into a record,
 * and returns it: off its squares as far as its glide has left it, shrunk
 * by a turn as it springs back, narrowed and stretched by a squeeze, and
 * breathing while it settles on the pile.
 *
 * @param settling Whether its settle is counting down, as it lies on the
 *   pile in a game that isn't relaxed, so its breath says it will rest.
 */
export function clumpLookAt(
  memory: ClumpMemory,
  settling: boolean,
  now: PlayMs,
  feel: Feel,
  into: ClumpLook,
): ClumpLook {
  const left = glideLeft(memory, now, feel);
  const pop = turnPopAt(memory.turnedAt, now, feel);
  const squeeze = squeezeAt(memory.squeezedAt, now, feel);
  const breath = settling
    ? feel.breath * Math.sin(now / feel.breathRadianMs)
    : 0;
  into.x = memory.glide.x * left;
  into.y = memory.glide.y * left;
  into.scaleX = pop * (1 - squeeze);
  into.scaleY = pop * (1 + squeeze * feel.bulge + breath);
  return into;
}

/** Moves where the clump is drawn off its squares by so far, on from what its glide had left of it by a time. */
function glideBy(
  memory: ClumpMemory,
  x: number,
  y: number,
  now: PlayMs,
  feel: Feel,
): void {
  const left = glideLeft(memory, now, feel);
  memory.glide.x = memory.glide.x * left + x;
  memory.glide.y = memory.glide.y * left + y;
  memory.glidedAt = now;
}

/** Returns the share of its way off its squares the clump's glide has left by a time, 1/e of it each `glideMs`. */
function glideLeft(memory: ClumpMemory, now: PlayMs, feel: Feel): number {
  return Math.exp(-(now - memory.glidedAt) / feel.glideMs);
}

/** Returns how far a turn has shrunk the clump at a time: to `turnScale` as it turns, springing back to its size. */
function turnPopAt(turnedAt: PlayMs | null, now: PlayMs, feel: Feel): number {
  if (turnedAt === null || now - turnedAt >= feel.turnMs) return 1;
  return lerp(
    feel.turnScale,
    1,
    SHARED_EASE.out((now - turnedAt) / feel.turnMs),
  );
}

/** Returns how far a squeeze has narrowed the clump at a time, as a share: out to `squeeze` and back over its time. */
function squeezeAt(squeezedAt: PlayMs | null, now: PlayMs, feel: Feel): number {
  if (squeezedAt === null || now - squeezedAt >= feel.squeezeMs) return 0;
  return (
    feel.squeeze * Math.sin((Math.PI * (now - squeezedAt)) / feel.squeezeMs)
  );
}
