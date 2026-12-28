// What plays out where a sleeper wakes: it grows, floats up over the sky's
// top and fades out, and tufts of its fur fly off it.

import { easeOutCubic, fadeAlpha, lerp, shareDone } from "@fz/core/math";
import { hashShareOf } from "@fz/core/random";
import type { Playing } from "@fz/core/turns";
import type { CellFit } from "@fz/phaser/layout";
import { SKY_HEIGHT } from "../../rules/field/sky";
import type { SleeperKind } from "../../rules/flocks/kinds";
import { SLEEPER_FURS, TUFTS } from "../art/frame_names";
import { addSprite } from "../board/draws";
import type { Drawn } from "../board/drawn";
import type { SpriteDraw } from "../board/frame";
import type { Feel } from "../feel";
import { type Fall, LONG_LANDED, comeOver } from "../life/landings";
import type { Moment } from "../life/moment";
import { type Pose, standAt } from "../life/pose";
import { swungAt } from "../life/swing";

/** What each draw of a wake is for, as the salt it is hashed with. */
const DRAWS = {
  /** The side it sways to first. */
  side: 0x73696465,
  /** The way its tufts are turned about it. */
  tufts: 0x74756674,
} as const satisfies Readonly<Record<string, number>>;

/** Records a wake as it plays out, from where the sleeper woke. */
export interface Wake extends Playing {
  kind: SleeperKind;
  /** The serial of its event, by which what is random of it is drawn. */
  serial: number;
  /** How it fell, for one that had just landed on the rug. */
  fall: Fall;
}

/** Returns a record of a wake that isn't playing. */
export function createWake(): Wake {
  return {
    at: -Infinity,
    x: 0,
    y: 0,
    kind: "light",
    serial: 0,
    fall: LONG_LANDED,
  };
}

/**
 * Poses a woken sleeper as it floats off, and returns whether any of it is
 * still to be seen: growing where it woke, then rising ever faster, swaying,
 * and fading out at the sky's top, its eyes wide and its fur on end at first
 * and then with a smile.
 *
 * It is whole as it wakes, however high, so one near the top fades over what
 * it has left to rise. One that had just landed comes over to its place on
 * the rug as it grows, where its ring and its tufts already fly.
 */
export function poseFloat(
  pose: Pose,
  { at, x, y, serial, fall }: Readonly<Wake>,
  moment: Moment,
): boolean {
  const { playMs, feel } = moment;
  const risingMs = Math.max(0, playMs - at - feel.floatAfterMs);
  const risen = risenIn(risingMs / 1000, feel);
  const toRise = SKY_HEIGHT + feel.floatGoneAbove - y;
  // Asked this way round, so one that never woke, whose rise is NaN at no
  // speed, is not seen either.
  if (!(risen < toRise)) return false;

  const side = hashShareOf(serial, DRAWS.side, 0, 0) < 0.5 ? -1 : 1;
  const swung = swungAt(risingMs, feel.floatSwayMs);
  standAt(pose, x + side * feel.floatSway * swung, y + risen);
  comeOver(pose, fall, moment);
  const grown = easeOutCubic(shareDone(at, playMs, feel.floatAfterMs));
  pose.wide = lerp(1, feel.wokenScale, grown);
  pose.tall = pose.wide;
  pose.alpha = Math.min(1, (toRise - risen) / Math.min(feel.floatFade, toRise));
  const startled = playMs - at < feel.wokenMs;
  pose.face = startled ? "woken" : "smiling";
  pose.lift = startled ? SLEEPER_FURS.woken : SLEEPER_FURS.rest;
  return true;
}

/** Adds the tufts of a wake to those a frame draws: thrown evenly about it, slowing as they fly, falling and fading. */
export function addTufts(
  tufts: Drawn<SpriteDraw>,
  layout: CellFit,
  { at, x, y, kind, serial }: Readonly<Wake>,
  { playMs, feel }: Moment,
): void {
  const sinceMs = playMs - at;
  if (sinceMs >= feel.tuftMs) return;
  const flown = feel.tuftFly * (1 - Math.exp(-sinceMs / feel.tuftFlyMs));
  const fallen = feel.tuftFall * (sinceMs / 1000) ** 2;
  const turned = hashShareOf(serial, DRAWS.tufts, 0, 0);
  for (let i = 0; i < feel.tufts; i++) {
    const angle = 2 * Math.PI * (i / feel.tufts + turned);
    const draw = addSprite(
      tufts,
      layout,
      TUFTS[kind],
      x + flown * Math.cos(angle),
      y + flown * Math.sin(angle) - fallen,
    );
    draw.scaleX = feel.tuftScale;
    draw.scaleY = feel.tuftScale;
    draw.alpha = fadeAlpha(sinceMs / feel.tuftMs);
  }
}

/** Returns how far a woken sleeper has risen, so many seconds after it leaves where it woke. */
function risenIn(seconds: number, { floatSpeed, floatGather }: Feel): number {
  return (floatSpeed + floatGather * seconds) * seconds;
}
