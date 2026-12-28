import type { FieldView } from "../field/field";

/**
 * Describes a field as storage and a bug report keep it: all of it but what
 * a game taken up starts again. What happened, the steering, and sparks or a
 * jolt asked for start empty, and the numbers it plays by are worked out from
 * its speed.
 */
export type SavedField = Omit<FieldView, "events" | "tuning">;

/** Returns what is kept of a field, in play or over, copied, so play doesn't change it. */
export function savedFieldOf(field: FieldView): SavedField {
  const { flock } = field;
  return {
    seed: field.seed,
    draws: field.draws,
    speed: field.speed,
    nextId: field.nextId,
    steps: field.steps,
    waiting: field.waiting,
    over: field.over,
    wave: field.wave,
    score: field.score,
    you: { ...field.you },
    flock: flock && { ...flock, sleepers: flock.sleepers.map(copyOf) },
    gap: field.gap,
    sparks: field.sparks.map(copyOf),
    yawns: field.yawns.map(copyOf),
    tumblers: field.tumblers.map(copyOf),
    rug: field.rug.map(copyOf),
    tally: { ...field.tally },
  };
}

/** Returns a copy of a thing on the field. */
function copyOf<T extends object>(thing: T): T {
  return { ...thing };
}
