// What flies from a room thing as it answers a tap, at a time, as the
// sketch's flying() draws it: 4 stars popping round a starry thing, 5 drops
// arcing up and out of the bath and 3 puffs of steam rising from the
// kettle, each placed about the thing's picture in a room's units and
// written into a record of a pool the scene keeps, so a frame makes no
// records. What still flies as the thing stops answering is cut, as the
// sketch draws it only while the thing answers.

import { itemAt } from "@fz/core/records";
import type { AnswerEffect } from "../../../rules/catalog/room_things";
import type { View } from "../../art/drawing";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import type { Effect } from "../moment";

/** Describes what flies from a room thing as it answers a tap, as a moment spawns it. */
export type Flying = Extract<Effect, { readonly kind: AnswerEffect }>;

/** Describes a star popping from a room thing at a frame, in a room's units: its middle, its radius and its turn in degrees clockwise. */
export interface StarFrame {
  x: number;
  y: number;
  radius: number;
  turn: number;
}

/** Describes a drop splashed from the bath at a frame, in a room's units: its middle and its radius. */
export interface DropFrame {
  x: number;
  y: number;
  radius: number;
}

/** Describes a puff of steam from the kettle at a frame, in a room's units: its middle, its radius and how far it has faded, from 0, shown, to 1, gone. */
export interface PuffFrame {
  x: number;
  y: number;
  radius: number;
  fade: number;
}

/** Describes what flies from a room thing at a frame: the pools' pieces, records the scene keeps, and how many of each are drawn. */
export interface AnswerEffectsFrame {
  readonly stars: readonly StarFrame[];
  starsDrawn: number;
  readonly drops: readonly DropFrame[];
  dropsDrawn: number;
  readonly puffs: readonly PuffFrame[];
  puffsDrawn: number;
}

/** Returns a record for a star, none drawn. */
export function starRecord(): StarFrame {
  return { x: 0, y: 0, radius: 0, turn: 0 };
}

/** Returns a record for a drop, none drawn. */
export function dropRecord(): DropFrame {
  return { x: 0, y: 0, radius: 0 };
}

/** Returns a record for a puff of steam, none drawn. */
export function puffRecord(): PuffFrame {
  return { x: 0, y: 0, radius: 0, fade: 1 };
}

/** Returns how far through its life a piece that starts a while after its effect is, a share from 0 to 1, or none before it starts or once it is over. */
function lifeAt(
  since: number,
  startsMs: number,
  lifeMs: number,
): number | undefined {
  const t = (since - startsMs) / lifeMs;
  return t <= 0 || t >= 1 ? undefined : t;
}

/** Writes what flies from a room thing a while after it was tapped into the records, while it still answers and where the pool has room. */
export function sampleFlying(
  effect: Flying,
  since: number,
  feel: FeelTuning,
  into: AnswerEffectsFrame,
): void {
  if (since >= effect.untilMs - effect.atMs) {
    return;
  }
  switch (effect.kind) {
    case "stars":
      sampleStars(effect.view, since, feel, into);
      return;
    case "drops":
      sampleDrops(effect.view, since, feel, into);
      return;
    case "steam":
      sampleSteam(effect.view, since, feel, into);
      return;
  }
}

/**
 * Writes the stars that pop about a thing a while after it answered into
 * the records, where the pool has room: each a gap after the one before,
 * at its place about the thing, growing and shrinking away as it turns.
 */
function sampleStars(
  view: View,
  since: number,
  feel: FeelTuning,
  into: AnswerEffectsFrame,
): void {
  sampleStar(view, since, 0, feel.starFirstX, feel.starFirstY, feel, into);
  sampleStar(view, since, 1, feel.starSecondX, feel.starSecondY, feel, into);
  sampleStar(view, since, 2, feel.starThirdX, feel.starThirdY, feel, into);
  sampleStar(view, since, 3, feel.starFourthX, feel.starFourthY, feel, into);
}

/** Writes one of the stars about a thing, at its place in turn and across and down from the thing's middle as shares of half its width, into the records, while it pops and where the pool has room. */
function sampleStar(
  [cx, cy, half]: View,
  since: number,
  index: number,
  x: number,
  y: number,
  feel: FeelTuning,
  into: AnswerEffectsFrame,
): void {
  const t = lifeAt(since, index * feel.starsGapMs, feel.starMs);
  if (t === undefined || into.starsDrawn === into.stars.length) {
    return;
  }
  const star = itemAt(into.stars, into.starsDrawn);
  star.x = cx + x * half;
  star.y = cy + y * half;
  star.radius = Math.max(
    feel.starLeast,
    half * feel.starSize * eased("bump", t),
  );
  star.turn = feel.starTurnEach * index + feel.starSpin * t;
  into.starsDrawn++;
}

/**
 * Writes the drops the bath splashes a while after it answered into the
 * records, where the pool has room: each leaving a gap after the one
 * before, spreading out from its middle as it arcs up and falls.
 */
function sampleDrops(
  [cx, cy, half]: View,
  since: number,
  feel: FeelTuning,
  into: AnswerEffectsFrame,
): void {
  const middle = (feel.splashDrops - 1) / 2;
  for (let index = 0; index < feel.splashDrops; index++) {
    const t = lifeAt(since, index * feel.splashGapMs, feel.splashMs);
    if (t === undefined || into.dropsDrawn === into.drops.length) {
      continue;
    }
    const drop = itemAt(into.drops, into.dropsDrawn);
    drop.x =
      cx +
      (index - middle) * half * feel.splashSpread * (feel.splashSpreadFrom + t);
    drop.y = cy - half * (feel.splashFrom + feel.splashArc * t * (1 - t));
    drop.radius = half * feel.splashDropSize;
    into.dropsDrawn++;
  }
}

/**
 * Writes the puffs of steam the kettle puffs a while after it answered
 * into the records, where the pool has room: each leaving a gap after the
 * one before, swaying as it rises, growing and fading.
 */
function sampleSteam(
  [cx, cy, half]: View,
  since: number,
  feel: FeelTuning,
  into: AnswerEffectsFrame,
): void {
  for (let index = 0; index < feel.steamPuffs; index++) {
    const t = lifeAt(since, index * feel.steamGapMs, feel.steamMs);
    if (t === undefined || into.puffsDrawn === into.puffs.length) {
      continue;
    }
    const puff = itemAt(into.puffs, into.puffsDrawn);
    puff.x =
      cx +
      half *
        (feel.steamAcross +
          feel.steamSway *
            Math.sin(index * feel.steamSwayEach + t * feel.steamSwayRadians));
    puff.y = cy - half * (feel.steamFrom + feel.steamRise * t);
    puff.radius = half * (feel.steamSize + feel.steamGrows * t);
    puff.fade = 1 - (1 - t) * feel.steamOpacity;
    into.puffsDrawn++;
  }
}
