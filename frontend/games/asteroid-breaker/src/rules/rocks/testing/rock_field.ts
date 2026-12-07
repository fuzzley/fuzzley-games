import type { PickupId } from "../../catalog/pickups";
import type { RockKindId, RockSize } from "../../catalog/rocks";
import { FieldEventLog } from "../../field/events";
import { lastFewOn } from "../../field/fill";
import { createCrew } from "../../ship/pilots";
import { createCharge } from "../../sparks/charge";
import { createSparks } from "../../sparks/sparks";
import type { Place, Torus } from "../../torus";
import { createPickups } from "../drops";
import {
  type Rock,
  type RockField,
  addRock,
  createRocks,
  setOffBlasts,
  stepRocks,
} from "../rocks";

/** The field shape the rocks specs play on. */
export const FIELD: Torus = { width: 72, height: 40 };

/** Enough seeds that what a rock draws spans its spans. */
export const SEEDS: readonly number[] = Array.from(
  { length: 100 },
  (_, n) => n + 1,
);

/** Describes a field of rocks that a spec steps and moves the ship on by hand. */
export interface SpecField extends RockField {
  steps: number;
  ship: Place | null;
  pace: number;
  rockSpeed: number;
}

/** Describes the field a spec starts from. */
export interface FieldOptions {
  readonly cap?: number;
  readonly seed?: number;
  readonly waveKind?: RockKindId;
  readonly ship?: Place | null;
  /** The pickups its rocks may let go, none by default. */
  readonly pool?: readonly PickupId[];
  readonly rockSpeed?: number;
  /** The pilot's static, none by default. */
  readonly level?: number;
  /** How many whole rocks, or fewer, are its last few, its shape's by default. */
  readonly lastFew?: number;
}

/**
 * Returns a field of free rock slots, no step taken, no chance of a pickup and,
 * unless given one, no ship, its wave yet to hold more than its last few, so
 * no rock on it leans toward the ship until it has.
 */
export function rockField({
  cap = 8,
  seed = 1,
  waveKind = "stone",
  ship = null,
  pool = [],
  rockSpeed = 1,
  level = 0,
  lastFew = lastFewOn(FIELD),
}: FieldOptions = {}): SpecField {
  return {
    setup: { drops: 0, pool, pickupsAtOnce: 2 },
    torus: FIELD,
    rocks: createRocks(cap),
    waveKind,
    lastFew,
    hadMore: false,
    ship,
    pace: 1,
    rockSpeed,
    steps: 0,
    seed,
    draws: 0,
    pickups: createPickups(),
    lastDropAt: 0,
    score: 0,
    sparks: createSparks(),
    staticPoints: 0,
    rockPoints: 0,
    sparkPoints: 0,
    strayPoints: 0,
    crew: createCrew(),
    hits: 0,
    charge: createCharge(level),
    events: new FieldEventLog(),
  };
}

/** Lays a rock on a field, failing the spec if no slot is free. */
export function lay(
  field: SpecField,
  kind: RockKindId,
  size: RockSize,
  x = 36,
  y = 20,
  heading = 0,
): Rock {
  const rock = addRock(field, kind, size, x, y, heading);
  if (rock === null) throw new Error("No slot was free for the rock.");
  return rock;
}

/**
 * Steps a field at a pace as the field does its rocks: the step counted, blasts
 * due set off, then the rocks flown.
 */
export function stepFor(field: SpecField, steps: number, pace = 1): void {
  field.pace = pace;
  for (let step = 0; step < steps; step++) {
    field.steps += 1;
    setOffBlasts(field);
    stepRocks(field);
  }
}
