// What stands on a field a spec sets up, as the rules keep each: a flock and
// its sleepers, a tumbler, a yawn and a napper, each whole from what is named
// of it, and with no way behind it but for that. A field built by hand
// (built_field.ts) and one a picture draws (field_picture.ts) are both made
// of these, so what the rules add to one is added here alone.

import { type Place, standingAt } from "../rules/field/moving";
import type { Flock, Sleeper } from "../rules/flock/flock";
import { KINDS } from "../rules/flocks/kinds";
import type { Napper } from "../rules/hazards/rug";
import type { Tumbler } from "../rules/hazards/tumblers";
import type { Yawn } from "../rules/hazards/yawns";

/** Describes a thing on a field: where it is, and what of the rest is named. */
export type Built<T extends Place> = Place & Partial<T>;

/** More steps than any spec plays, by which what isn't set going is put off. */
export const NEVER = 1_000_000;

/** Returns a flock of sleepers, come in, that does nothing it isn't told to: it neither sways nor sinks, and has no one start to rock. */
export function flockOf(
  sleepers: Sleeper[],
  told: Partial<Omit<Flock, "sleepers">> = {},
): Flock {
  return {
    name: "Built",
    sway: "together",
    swayWidth: 0,
    swaySteps: NEVER,
    columns: sleepers.length,
    y: Math.min(...sleepers.map(({ y }) => y)),
    steps: 0,
    coming: false,
    low: false,
    sinkSpeed: 0,
    tumbleIn: NEVER,
    lastIn: NEVER,
    ...told,
    sleepers,
  };
}

/** Returns a sleeper of a flock, a light one, asleep and still, its id one past its place in a list, but for what is named of it. */
export function sleeperOf(sleeper: Built<Sleeper>, at = 0): Sleeper {
  const { kind = "light" } = sleeper;
  return {
    ...standingAt(sleeper),
    id: at + 1,
    kind,
    column: at,
    row: 0,
    sparks: KINDS[kind].sparks,
    stirring: false,
    yawnIn: NEVER,
    stretching: false,
    rocking: -1,
    staticIn: -1,
    staticFrom: null,
    ...sleeper,
  };
}

/** Returns a sleeper falling, halfway through its fall, its id one past its place in a list, but for what is named of it. */
export function tumblerOf(tumbler: Built<Tumbler>, at = 0): Tumbler {
  return {
    ...standingAt(tumbler),
    id: at + 1,
    kind: "tumbler",
    fromX: tumbler.x,
    fromY: tumbler.y,
    toX: tumbler.x,
    fallSteps: 120,
    steps: 60,
    side: 1,
    ...tumbler,
  };
}

/** Returns a yawn that has yet to drift, but for what is named of it. */
export function yawnOf(yawn: Built<Yawn>): Yawn {
  return { ...standingAt(yawn), fromX: yawn.x, steps: 0, ...yawn };
}

/** Returns a sleeper on the rug, a light one no one has pushed, its id one past its place in a list, but for what is named of it. */
export function napperOf(
  napper: Pick<Napper, "x"> & Partial<Napper>,
  at = 0,
): Napper {
  return { id: at + 1, kind: "light", pushed: 0, ...napper };
}
