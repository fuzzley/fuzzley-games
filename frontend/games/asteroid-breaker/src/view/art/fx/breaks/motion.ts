// Where each piece of a rock's break is drawn a time after it broke, in
// device pixels from its middle, written into records the scene keeps rather
// than allocating each frame, alongside low-corner round shapes for dust.

import { easeOutCubic, lerp, shareDone } from "@fz/core/math";
import type { ArtScale, Point } from "@fz/phaser/shapes";
import { TURN } from "../../../../rules/angles";
import type { RockKindId } from "../../../../rules/catalog/rocks";
import type { Moving } from "../../../../rules/torus";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import type { BeltPalette } from "../../../colors/palette";
import { inLight } from "../../../colors/rock_light";
import { mixTone } from "../../../colors/tones";
import { BREAK_MS } from "../../../effects/flourishes/timing";
import type { Part } from "../../rocks/cut";
import { litBy } from "../../rocks/light";
import { rockColor } from "../../rocks/rock_art";
import { polar } from "../../rocks/space";
import type { Energy } from "../energy";
import {
  type Break,
  DUST_RING,
  type Glint,
  PUFF_GROWS,
  type Puff,
  type Shard,
  type Tick,
  type TickStart,
  WHOLE_MS,
  sparkPoints,
} from "./shapes";

/** The least a line of a break is drawn, and how much a glint is padded, in CSS pixels. */
const LEAST_CSS_PX = { line: 1, glint: 0.6 } as const;

/**
 * How strongly a broken rock flashes toward its flash's tone, as it breaks,
 * how long it holds that, and when it has faded, in milliseconds.
 */
const FLASH = { most: 0.86, holds: 25, gone: 95 } as const;

/** How far toward the field a shard's color has gone as it is gone. */
const SHARD_FADE = 0.85;

/** How long a glint swells and goes, in milliseconds. */
const GLINT_MS = 150;

/** How hard a blow pushes a broken rock's shards along its way, in shares of the rock's radius. */
const PUSH = 0.38;

/**
 * Writes how far the blow that broke a rock pushes its shards into a
 * record and returns it: along the blow's way, a share along each axis or
 * none, as the rock lay before it turned, in shares of its radius.
 */
export function shardPushOf(
  wayX: number,
  wayY: number,
  turn: number,
  into: Moving,
): Moving {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  into.x = (wayX * cos + wayY * sin) * PUSH;
  into.y = (wayY * cos - wayX * sin) * PUSH;
  return into;
}

/** Describes a rock as it broke: how it breaks, how far it had turned, and how the blow pushes its shards. */
export interface Broken {
  readonly made: Break;
  /** How far it had turned, in radians. */
  readonly turn: number;
  /** The blow's push on its shards, as {@link shardPushOf} writes it. */
  readonly push: Readonly<Moving>;
}

/**
 * Describes a polygon of a break or a held hit at a moment, written each
 * frame: its place, in device pixels from the middle it plays about; how
 * far it is turned, in radians; how many device pixels a share of its
 * points' unit takes; its color; and how opaque it is.
 */
export interface Placed {
  x: number;
  y: number;
  turn: number;
  scale: number;
  color: number;
  alpha: number;
}

/** Describes a line of a spark at a moment, in device pixels from the middle it plays about, written each frame. */
export interface Streak {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  width: number;
  color: number;
  alpha: number;
}

/** Describes a disc of dust, or the ring it spreads on, at a moment, in device pixels from the break's middle, written each frame. */
export interface Round {
  x: number;
  y: number;
  radius: number;
  /** How wide its ring is, or 0 for a disc. */
  width: number;
  color: number;
  alpha: number;
}

/** Describes a polygon a round of a unit's radius is drawn as. */
export interface RoundShape {
  /** Its sides, each from a corner to the next, the last back to the first. */
  readonly sides: readonly (readonly [Point, Point])[];
  /** Its inside, as triangles fanned from its first corner. */
  readonly fan: readonly (readonly [Point, Point, Point])[];
  /** How far inside its circle each side falls, in shares of its radius. */
  readonly sag: number;
}

/** Returns a corner of a polygon of so many corners and a unit's radius, its first at the right. */
function cornerOf(corner: number, count: number): Point {
  return polar((corner / count) * TURN, 1);
}

/** Returns the polygon of so many corners a round of a unit's radius is drawn as. */
function roundShape(count: number): RoundShape {
  return {
    sides: Array.from({ length: count }, (_, side) => [
      cornerOf(side, count),
      cornerOf(side + 1, count),
    ]),
    fan: Array.from({ length: count - 2 }, (_, triangle) => [
      cornerOf(0, count),
      cornerOf(triangle + 1, count),
      cornerOf(triangle + 2, count),
    ]),
    sag: 1 - Math.cos(Math.PI / count),
  };
}

/**
 * The polygons a round is drawn as, fewest corners first, the finest apart.
 *
 * A break's dust is drawn in the fewest its size spares: `Graphics`' own
 * circles take a hundred corners, made anew each frame, and its fills
 * triangulate them, which a crowd of breaks can't spare.
 */
const ROUNDS: readonly RoundShape[] = [6, 8, 12, 16, 24, 32].map(roundShape);
const FINEST_ROUND = roundShape(48);

/**
 * How far inside its circle a round's sides may fall, in CSS pixels: a
 * puff of dust, small, soft and fading, further than the ring it spreads
 * on, whose edge is long.
 */
export const ROUND_SAG = { ring: 0.5, puff: 0.75 } as const;

/**
 * Returns the polygon of fewest corners a round of a radius, in device
 * pixels, is drawn as, its sides falling no further inside its circle than
 * so many CSS pixels at a pixel ratio, or the finest there is.
 */
export function roundOf(
  radius: number,
  sag: number,
  pixelRatio: number,
): RoundShape {
  const most = sag * pixelRatio;
  for (const round of ROUNDS) {
    if (radius * round.sag <= most) return round;
  }
  return FINEST_ROUND;
}

/** Returns a share that rises to 1 at a peak and falls back, for a thing that shows and goes. */
function swell(share: number, peak: number): number {
  if (share <= 0 || share >= 1) return 0;
  return share < peak ? share / peak : 1 - (share - peak) / (1 - peak);
}

/** Returns how strongly a broken rock flashes, a time after it broke: held, then fading. */
function flashOf(since: number): number {
  return (
    FLASH.most * (1 - shareDone(FLASH.holds, since, FLASH.gone - FLASH.holds))
  );
}

/**
 * Returns the tone an ink flashes in as its rock is struck: nearly white on
 * a dark field, and a pale tint of the ink on a light one, where white would
 * be the field itself.
 */
function flashTone(ink: number, palette: Pick<BeltPalette, "mode">): number {
  return mixTone(ink, 0xffffff, palette.mode === "light" ? 0.62 : 0.9);
}

/** Returns the ink a part of a kind of rock is drawn in: a crystal's gems in its own, its body in a stone's. */
function inkOf(kind: RockKindId, part: Part, palette: BeltPalette): number {
  return part === "gem" ? palette.rocks.crystal : rockColor(kind, palette);
}

/** Returns a rock's radius in device pixels at a scale. */
function radiusOf(made: Break, scale: ArtScale): number {
  return ROCK_RADIUS[made.shape.size] * scale.unit;
}

/**
 * Writes the rock whole, a time after it broke, into a record and returns
 * whether it shows: its outline, about its middle, turned as it was,
 * flashing, until it comes apart.
 */
export function wholeAt(
  { made, turn }: Broken,
  since: number,
  palette: BeltPalette,
  scale: ArtScale,
  into: Placed,
): boolean {
  if (since >= WHOLE_MS) return false;
  const ink = rockColor(made.shape.kind, palette);
  into.x = 0;
  into.y = 0;
  into.turn = turn;
  into.scale = radiusOf(made, scale);
  into.color = mixTone(ink, flashTone(ink, palette), flashOf(since));
  into.alpha = 1;
  return true;
}

/**
 * Writes one of a broken rock's shards, a time after it broke, into a record
 * and returns whether it shows: once the rock has come apart, flying out
 * along its way and the blow's, slowing, tumbling and shrinking, lit as the
 * field's light falls on the way it faces, flashing first, and fading into
 * the field's color and out as its life runs.
 */
export function shardAt(
  shard: Shard,
  { made, turn, push }: Broken,
  since: number,
  palette: BeltPalette,
  scale: ArtScale,
  into: Placed,
): boolean {
  if (since < WHOLE_MS) return false;
  const done = shareDone(WHOLE_MS, since, shard.life);
  if (done >= 1) return false;
  const heading =
    Math.atan2(shard.out.y + push.y, shard.out.x + push.x) + shard.sway;
  const far = shard.reach * easeOutCubic(done);
  const x = shard.at.x + Math.cos(heading) * far;
  const y = shard.at.y + Math.sin(heading) * far;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const radius = radiusOf(made, scale);
  const turned = turn + shard.spin * done;
  const ink = inkOf(made.shape.kind, shard.part, palette);
  const lit = inLight(ink, litBy(shard.facing, turned, palette.rockLight));
  const flashed = mixTone(lit, flashTone(ink, palette), flashOf(since));
  into.x = (x * cos - y * sin) * radius;
  into.y = (x * sin + y * cos) * radius;
  into.turn = turned;
  into.scale = radius * lerp(1, shard.shrink, done);
  into.color = mixTone(flashed, palette.field, done ** 1.6 * SHARD_FADE);
  into.alpha = 1 - done ** 3;
  return true;
}

/** Returns the tone a kind of rock's dust is drawn in: its body's ink mixed toward the field. */
function dustTone(kind: RockKindId, palette: BeltPalette): number {
  return mixTone(
    rockColor(kind, palette),
    palette.field,
    palette.mode === "light" ? 0.45 : 0.3,
  );
}

/** Returns how far a break's dust has spread, a time after it broke, from 0 to 1. */
function dustShare(since: number): number {
  return shareDone(15, since, BREAK_MS - 35);
}

/**
 * Writes the ring a broken rock's dust spreads on, a time after it broke,
 * into a record and returns whether it shows: spreading out past the rock's
 * edge, thinning and fading.
 */
export function dustAt(
  { made }: Broken,
  since: number,
  palette: BeltPalette,
  scale: ArtScale,
  into: Round,
): boolean {
  const done = dustShare(since);
  if (made.dust <= 0 || done <= 0 || done >= 1) return false;
  const radius = radiusOf(made, scale);
  into.x = 0;
  into.y = 0;
  into.radius =
    radius * (DUST_RING.from + DUST_RING.spread * easeOutCubic(done));
  into.width = Math.max(
    LEAST_CSS_PX.line * scale.pixelRatio,
    radius * DUST_RING.width * (1 - done) * made.dust,
  );
  into.color = dustTone(made.shape.kind, palette);
  into.alpha = 0.55 * (1 - done);
  return true;
}

/**
 * Writes a puff of a broken rock's dust, a time after it broke, into a record
 * and returns whether it shows: on the ring its dust spreads on, swelling
 * and fading.
 */
export function puffAt(
  puff: Puff,
  broken: Broken,
  since: number,
  palette: BeltPalette,
  scale: ArtScale,
  into: Round,
): boolean {
  if (!dustAt(broken, since, palette, scale, into)) return false;
  const done = dustShare(since);
  const angle = puff.angle + broken.turn;
  const far = into.radius * puff.at;
  into.x = Math.cos(angle) * far;
  into.y = Math.sin(angle) * far;
  into.radius =
    radiusOf(broken.made, scale) *
    puff.r *
    (PUFF_GROWS.from + PUFF_GROWS.by * done);
  into.width = 0;
  into.alpha = 0.42 * (1 - done) * Math.min(1, broken.made.dust);
  return true;
}

/** Writes a streak along an angle, from so near its point to so far, at an alpha, into a record. */
function streakAlong(
  streak: Streak,
  angle: number,
  near: number,
  far: number,
  alpha: number,
): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  streak.fromX = cos * near;
  streak.fromY = sin * near;
  streak.toX = cos * far;
  streak.toY = sin * far;
  streak.alpha = alpha;
}

/**
 * Writes a spark of light, a time after it was thrown, into two records,
 * its body and its bright head, and returns whether it shows: flying out
 * from so far off its point along its way turned by an angle, shortening
 * and fading, in device pixels at a scale.
 */
export function tickAt(
  tick: Tick,
  since: number,
  start: TickStart,
  turn: number,
  energy: Energy,
  scale: ArtScale,
  body: Streak,
  hot: Streak,
): boolean {
  if (since < tick.delay) return false;
  const done = shareDone(tick.delay, since, tick.life);
  if (done >= 1) return false;
  const { unit } = scale;
  const head = (start.from + tick.reach * easeOutCubic(done)) * unit;
  const tail = Math.max(
    start.from * unit,
    head - tick.length * unit * (1 - done * 0.7),
  );
  const width = Math.max(
    LEAST_CSS_PX.line * scale.pixelRatio,
    start.width * unit * (1 - done * 0.4),
  );
  const alpha = 1 - done * done;
  const angle = tick.angle + turn;
  streakAlong(body, angle, tail, head, alpha);
  body.width = width;
  body.color = energy.body;
  streakAlong(hot, angle, lerp(tail, head, 0.55), head, alpha);
  hot.width = width * 0.6;
  hot.color = energy.hot;
  return true;
}

/**
 * Writes one of a broken rock's sparks, a time after it broke, into two
 * records, as {@link tickAt} does, from near its middle.
 */
export function sparkAt(
  tick: Tick,
  { made }: Broken,
  since: number,
  energy: Energy,
  scale: ArtScale,
  body: Streak,
  hot: Streak,
): boolean {
  return tickAt(tick, since, made.sparkStart, 0, energy, scale, body, hot);
}

/** A glint's corners, a unit out, unturned. */
export const GLINT_POINTS = sparkPoints(1, 0.2, 0);

/**
 * Writes one of a broken rock's glints, a time after it broke, into a
 * record and returns whether it shows: a star of {@link GLINT_POINTS},
 * swelling and going, in white on a dark field and in the rock's ink on a
 * light one.
 */
export function glintAt(
  glint: Glint,
  { made, turn }: Broken,
  since: number,
  palette: BeltPalette,
  scale: ArtScale,
  into: Placed,
): boolean {
  if (since < glint.delay) return false;
  const done = shareDone(glint.delay, since, GLINT_MS);
  if (done >= 1) return false;
  const radius = radiusOf(made, scale);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  into.x = (glint.at.x * cos - glint.at.y * sin) * radius;
  into.y = (glint.at.x * sin + glint.at.y * cos) * radius;
  into.turn = glint.turn;
  into.scale =
    radius * glint.r * swell(done, 0.35) +
    LEAST_CSS_PX.glint * scale.pixelRatio;
  into.color =
    palette.mode === "light"
      ? rockColor(made.shape.kind, palette)
      : palette.glint;
  into.alpha = 0.95;
  return true;
}
