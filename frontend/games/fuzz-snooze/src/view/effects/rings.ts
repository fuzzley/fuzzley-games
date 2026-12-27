// What spreads and fades where something happened: the ring at a wake, a
// stir or a landing, the broken one where a yawn pops, and the puff of a
// yawn over you as you turn drowsy.

import { fadeAlpha } from "@fz/core/math";
import type { Playing } from "@fz/core/turns";
import type { CellFit } from "@fz/phaser/layout";
import { RING_RADII } from "../art/frame_names";
import { addSprite } from "../board/draws";
import type { Drawn } from "../board/drawn";
import type { SpriteDraw } from "../board/frame";
import type { Moment } from "../life/moment";

/** Names a ring that spreads and fades: a whole one, or the broken one of a popped yawn. */
export type RingFrame = keyof typeof RING_RADII;

/** Records a ring as it spreads, from where something happened. */
export interface Ring extends Playing {
  frame: RingFrame;
}

/** Returns a record of a ring that isn't spreading. */
export function createRing(): Ring {
  return { at: -Infinity, x: 0, y: 0, frame: "ring" };
}

/** Returns a record of a puff that isn't rising. */
export function createPuff(): Playing {
  return { at: -Infinity, x: 0, y: 0 };
}

/** Adds a ring to those a frame draws, as wide as it has spread. */
export function addRing(
  rings: Drawn<SpriteDraw>,
  layout: CellFit,
  frame: RingFrame,
  { at, x, y }: Readonly<Playing>,
  { playMs, feel }: Moment,
): void {
  const pops = frame === "pop";
  const lastsMs = pops ? feel.popMs : feel.ringMs;
  const sinceMs = playMs - at;
  if (sinceMs >= lastsMs) return;
  const from = pops ? feel.popFrom : feel.ringFrom;
  const speed = pops ? feel.popSpeed : feel.ringSpeed;
  const draw = addSprite(rings, layout, frame, x, y);
  draw.scaleX = (from + (speed * sinceMs) / 1000) / RING_RADII[frame];
  draw.scaleY = draw.scaleX;
  draw.alpha = fadeAlpha(sinceMs / lastsMs);
}

/** Adds the puff that rises over you as you turn drowsy to the yawns a frame draws, growing and fading. */
export function addPuff(
  yawns: Drawn<SpriteDraw>,
  layout: CellFit,
  { at, x, y }: Readonly<Playing>,
  { playMs, feel }: Moment,
): void {
  const sinceMs = playMs - at;
  if (sinceMs >= feel.puffMs) return;
  const seconds = sinceMs / 1000;
  const height = y + feel.puffFrom + feel.puffSpeed * seconds;
  const draw = addSprite(yawns, layout, "yawn", x, height);
  draw.scaleX = 1 + feel.puffGrowth * seconds;
  draw.scaleY = draw.scaleX;
  draw.alpha = feel.puffAlpha * fadeAlpha(sinceMs / feel.puffMs);
}
