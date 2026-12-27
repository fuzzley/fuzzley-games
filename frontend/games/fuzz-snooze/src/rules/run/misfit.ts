// Whether the parts of a field read back from JSON, each sound alone, agree
// with one another as those of a field in play do.

import { itemAt, keysOf } from "@fz/core/records";
import { FieldEventLog } from "../field/events";
import type { Field } from "../field/field";
import { NEAREST_NEIGHBOR } from "../field/sky";
import { bringFlock } from "../flock/coming";
import type { Flock, FlockPlace, Sleeper } from "../flock/flock";

/** What rounding may take off the width between you and a napper that stops you, in widths. */
const HAIR = 1e-9;

/** Holds each sleeper a wave's flock came with, as it came, by its id. */
type Arrivals = ReadonlyMap<number, Sleeper>;

/**
 * Returns the path of the first part of a field that doesn't agree with the
 * rest, as no game comes to it, or null where they all agree.
 *
 * Everyone asleep, in the flock, in the air or on the rug, is held to be one
 * of those its wave's flock comes with in this build, and there once. So a
 * game kept in a wave whose flock has since been given other sleepers, or
 * whose kinds take another number of sparks, may not fit.
 */
export function misfitIn(field: Field): string | null {
  const { draws, nextId, tally, flock, gap, over } = field;
  // Each sleeper that has come drew its first wait for a yawn.
  if (draws < nextId - 1) return "draws";
  if (tally.met > tally.sparks) return "tally.met";
  if (over && (flock?.sleepers ?? []).length === 0) return "over";
  const isSkyEmpty = flock === null;
  if (isSkyEmpty !== gap > 0) return "gap";
  return isSkyEmpty ? sleeperUnderNone(field) : flockMisfit(field, flock);
}

/** Returns which list of those asleep has someone in it on a field with no flock, which leaves nobody behind, or null. */
function sleeperUnderNone({ tumblers, rug }: Field): string | null {
  if (tumblers.length > 0) return "tumblers";
  return rug.length > 0 ? "rug" : null;
}

/** Returns what of a flock, or of those who came with it, isn't as play may have left it, or null. */
function flockMisfit(field: Field, flock: Flock): string | null {
  const fresh = flockAsItComes(field);
  if (flock.columns !== fresh?.columns) return "flock.columns";
  const firstId = field.nextId - fresh.sleepers.length;
  if (firstId < 1) return "nextId";
  const came: Arrivals = new Map(
    fresh.sleepers.map((sleeper, at) => [firstId + at, sleeper]),
  );
  return (
    strangerIn(field, flock, came) ??
    changeIn(field, flock, came) ??
    (isRugClear(field) ? null : "rug")
  );
}

/** Returns the first on a field asleep who didn't come with its flock, as its kind, or is there twice, or null. */
function strangerIn(
  { tumblers, rug }: Field,
  { sleepers }: Flock,
  came: Arrivals,
): string | null {
  const lists = { "flock.sleepers": sleepers, tumblers, rug };
  const seen = new Set<number>();
  for (const part of keysOf(lists)) {
    for (const [at, { id, kind }] of lists[part].entries()) {
      if (seen.has(id) || came.get(id)?.kind !== kind) {
        return `${part}.${String(at)}`;
      }
      seen.add(id);
    }
  }
  return null;
}

/** Returns the first in a flock or in the air whom play can't have left so, each having come with the flock, or null. */
function changeIn(
  { tumblers }: Field,
  { sleepers }: Flock,
  came: Arrivals,
): string | null {
  const changed = sleepers.findIndex((each) => !isAsPlayLeaves(each, came));
  if (changed >= 0) return `flock.sleepers.${String(changed)}`;
  const landed = tumblers.findIndex(
    ({ steps, fallSteps }) => steps >= fallSteps,
  );
  return landed >= 0 ? `tumblers.${String(landed)}` : null;
}

/** Returns whether you and the nappers on the rug are each side by side with the next at the nearest. */
function isRugClear({ you, rug }: Field): boolean {
  const places = [you, ...rug].map(({ x }) => x).sort((a, b) => a - b);
  return places.every(
    (x, at) => at === 0 || x - itemAt(places, at - 1) > NEAREST_NEIGHBOR - HAIR,
  );
}

/** Returns whether a sleeper still in the flock is as play may have left it: in its place, stirring once a spark has reached it, stretching only as a yawner, and with static coming only from one of its kind. */
function isAsPlayLeaves(sleeper: Sleeper, came: Arrivals): boolean {
  const { id, kind, sparks, stirring, stretching } = sleeper;
  const before = came.get(id);
  if (before === undefined || !isSamePlace(sleeper, before)) return false;
  const isReached = sparks < before.sparks;
  if (sparks > before.sparks || stirring !== isReached) return false;
  if (stretching && kind !== "yawner") return false;
  const { staticIn, staticFrom } = sleeper;
  if (staticFrom === null) return true;
  const alike = [...came.values()].filter((each) => each.kind === kind);
  return staticIn > 0 && alike.some((each) => isSamePlace(each, staticFrom));
}

/** Returns whether two places in a flock are the same one. */
function isSamePlace(one: FlockPlace, other: FlockPlace): boolean {
  return one.column === other.column && one.row === other.row;
}

/** Returns the flock a field's wave brings, as it comes, which leaves the field as it is. */
function flockAsItComes(field: Field): Flock | null {
  const before: Field = {
    ...field,
    wave: field.wave - 1,
    events: new FieldEventLog(),
  };
  bringFlock(before);
  return before.flock;
}
