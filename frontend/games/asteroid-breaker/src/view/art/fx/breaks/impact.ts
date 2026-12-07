// A held hit's spark: the ticks and four-point flash thrown where a shot
// struck a rock that held, back the way the shot came, and where on the
// rock's rim it sits.

import { shareDone } from "@fz/core/math";
import { createRandom } from "@fz/core/random";
import type { ArtScale } from "@fz/phaser/shapes";
import { TURN } from "../../../../rules/angles";
import type { RockKindId } from "../../../../rules/catalog/rocks";
import type { Rock } from "../../../../rules/rocks/rocks";
import { type Place, type Torus, across } from "../../../../rules/torus";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import type { BeltPalette } from "../../../colors/palette";
import { HELD_MS } from "../../../effects/flourishes/timing";
import { rockShape } from "../../rocks/rock_art";
import { around, reachAt } from "../../rocks/space";
import type { Energy } from "../energy";
import { type Placed, type Streak, tickAt } from "./motion";
import { type Tick, type TickStart, makeTicks, sparkPoints } from "./shapes";

/** How long a held hit's spark takes as the kit's impact plays it, which its whole time stretches over. */
const IMPACT_MS = 160;

/**
 * How many shapes of a held hit's spark there are, each from a seed of its
 * own, one picked for each hit, so hits in a row throw their ticks apart.
 */
const IMPACT_SHAPES = 8;

/** How long the four-point spark at a held hit lasts, as its impact plays it, in milliseconds. */
const IMPACT_FLASH_MS = 80;

/** How far from a held hit its sparks start, and how wide they are. */
const IMPACT_START: TickStart = { from: 0.15, width: 0.1 };

/**
 * Returns the sparks a held hit throws, as the kit's impact makes them from
 * a seed: so many, fanned back about the way the shot came, each to a
 * reach in field units.
 */
export function makeImpact(count: number, seed: number): readonly Tick[] {
  return makeTicks(createRandom(seed * 97 + 5), count, {
    fan: TURN * 0.42,
    reach: [0.7, 1.3],
    length: [0.3, 0.5],
    life: [110, 150],
    delay: 10,
  });
}

/** Returns each shape of a held hit's sparks, so many in each, made once. */
function impactShapes(count: number): readonly (readonly Tick[])[] {
  return Array.from({ length: IMPACT_SHAPES }, (_, seed) =>
    makeImpact(count, seed + 1),
  );
}

/** The shapes of the sparks a held hit throws: more off iron, which rings. */
const IMPACTS = { iron: impactShapes(7), other: impactShapes(5) } as const;

/**
 * Returns the sparks a held hit on a kind of rock throws, the shape its
 * event's serial picks, so hits in a row throw theirs apart.
 */
export function impactOf(kind: RockKindId, serial: number): readonly Tick[] {
  return around(IMPACTS[kind === "iron" ? "iron" : "other"], serial);
}

/** Returns how far a held hit's spark is through the kit's impact, a time after the hit: its time stretched over the hit's. */
function impactSince(since: number): number {
  return since * (IMPACT_MS / HELD_MS);
}

/**
 * Writes one of a held hit's sparks, a time after the hit, into two records,
 * as {@link tickAt} does, fanned back about the way the shot came.
 */
export function impactTickAt(
  tick: Tick,
  toward: number,
  since: number,
  energy: Energy,
  scale: ArtScale,
  body: Streak,
  hot: Streak,
): boolean {
  return tickAt(
    tick,
    impactSince(since),
    IMPACT_START,
    toward,
    energy,
    scale,
    body,
    hot,
  );
}

/** A held hit's four-point spark's corners, a unit out, unturned. */
export const IMPACT_POINTS = sparkPoints(1, 0.3, 0);

/** How far a held hit's four-point spark reaches as it starts, in field units. */
const IMPACT_FLASH = 0.42;

/**
 * Writes the four-point spark where a held hit struck, a time after it,
 * into a record and returns whether it shows: a star of
 * {@link IMPACT_POINTS} turned to the way the shot came, shrinking and
 * fading, in the energy's bright middle.
 */
export function impactFlashAt(
  toward: number,
  since: number,
  energy: Energy,
  scale: ArtScale,
  into: Placed,
): boolean {
  const done = shareDone(0, impactSince(since), IMPACT_FLASH_MS);
  if (done >= 1) return false;
  into.x = 0;
  into.y = 0;
  into.turn = toward;
  into.scale = IMPACT_FLASH * scale.unit * (1 - done * 0.6);
  into.color = energy.hot;
  into.alpha = 1 - done;
  return true;
}

/**
 * How far from where it struck any of a held hit's spark is drawn, at most,
 * in field units, short of the pixel or so its finest lines are drawn at
 * least: its four-point spark, and the heads of the longest-reaching
 * sparks of any of its shapes, off iron or any other kind.
 */
export const HELD_REACH = Math.max(
  IMPACT_FLASH,
  ...[...IMPACTS.iron, ...IMPACTS.other].flatMap((ticks) =>
    ticks.map(
      ({ reach }) => IMPACT_START.from + reach + IMPACT_START.width / 2,
    ),
  ),
);

/**
 * Returns how far a rock's rim lies from its middle toward a way, in field
 * units, where a held hit's spark is thrown from: its outline turned as the
 * rock has turned.
 */
export function rimToward(
  rock: Pick<Rock, "kind" | "size" | "outline" | "angle">,
  toward: number,
): number {
  return (
    reachAt(rockShape(rock).outline, toward - rock.angle) *
    ROCK_RADIUS[rock.size]
  );
}

/**
 * Returns the way, in radians, from a place on the field back toward where
 * a shot came from: toward the ship the shortest way across the wrap, or,
 * while none flies, toward the field's light, as a held hit's flash stands.
 */
export function towardShip(
  field: {
    readonly ship: Readonly<Place> | null;
    readonly torus: Readonly<Torus>;
  },
  x: number,
  y: number,
  palette: Pick<BeltPalette, "rockLight">,
): number {
  const { ship, torus } = field;
  if (ship === null) {
    const { way } = palette.rockLight;
    return Math.atan2(way.y, way.x);
  }
  return Math.atan2(
    across(y, ship.y, torus.height),
    across(x, ship.x, torus.width),
  );
}
