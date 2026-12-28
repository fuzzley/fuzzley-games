// A field built by hand, which a spec of the view draws, and how what was
// drawn of it is read back: just what a spec names is on it, wherever the
// rules would put it.

import { eventsSince } from "@fz/core/testing";
import type { CellFit } from "@fz/phaser/layout";
import { type FieldEvent, FieldEventLog } from "../rules/field/events";
import { type Field, layOut } from "../rules/field/field";
import { type Place, standingAt } from "../rules/field/moving";
import { SKY_HEIGHT } from "../rules/field/sky";
import type { Sleeper } from "../rules/flock/flock";
import type { Napper } from "../rules/hazards/rug";
import type { Tumbler } from "../rules/hazards/tumblers";
import type { Yawn } from "../rules/hazards/yawns";
import { PINNED_TUNING, type Tuning } from "../rules/tuning";
import type { Spark, You } from "../rules/you/you";
import type { Drawn } from "../view/board/drawn";
import { PINNED_FEEL } from "../view/feel";
import type { Moment } from "../view/life/moment";
import {
  type Built,
  flockOf,
  napperOf,
  sleeperOf,
  tumblerOf,
  yawnOf,
} from "./field_records";

// Handed on, for a spec that poses one of them on no field.
export { sleeperOf, tumblerOf };

/** The moment a last step leaves off at, at the start of play and by the pinned numbers, for a spec to change what it tells of. */
export const AS_STEPPED: Moment = {
  playMs: 0,
  share: 1,
  settled: 0,
  feel: PINNED_FEEL,
  tuning: PINNED_TUNING,
};

/** Says what is on a built field, and what of you a spec names. */
export interface FieldParts {
  readonly you?: Partial<You>;
  /** The flock's sleepers, light ones unless said. Ids run on from 1 through them, the tumblers and those on the rug, but where one is named. */
  readonly sleepers?: readonly Built<Sleeper>[];
  readonly tumblers?: readonly Built<Tumbler>[];
  readonly yawns?: readonly Built<Yawn>[];
  readonly sparks?: readonly Built<Spark>[];
  /** Those asleep on the rug, light ones unless said. */
  readonly rug?: readonly (Pick<Napper, "x"> & Partial<Napper>)[];
  readonly over?: boolean;
  readonly waiting?: boolean;
  /** What of the tuning a spec sets, the rest the pinned. */
  readonly tuning?: Partial<Tuning>;
}

/**
 * Returns a field in play with just what is named on it: you still in the
 * middle of the rug, no flock where no sleeper is named, and nothing on its
 * way from a last place unless one is given.
 */
export function builtField({
  you = {},
  sleepers = [],
  tumblers = [],
  yawns = [],
  sparks = [],
  rug = [],
  over = false,
  waiting = false,
  tuning = {},
}: FieldParts = {}): Field {
  const blank = layOut(1, "normal", PINNED_TUNING);
  const x = you.x ?? blank.you.x;
  const flock = sleepers.map(sleeperOf);
  const falling = tumblers.map((tumbler, at) =>
    tumblerOf(tumbler, flock.length + at),
  );
  const napping = rug.map((napper, at) =>
    napperOf(napper, flock.length + falling.length + at),
  );
  const ids = [...flock, ...falling, ...napping].map(({ id }) => id);
  return {
    ...blank,
    nextId: Math.max(0, ...ids) + 1,
    over,
    waiting,
    tuning: { ...blank.tuning, ...tuning },
    you: { ...blank.you, ...you, x, lastX: you.lastX ?? x },
    flock: flock.length > 0 ? flockOf(flock) : null,
    tumblers: falling,
    yawns: yawns.map(yawnOf),
    sparks: sparks.map((spark) => ({ ...standingAt(spark), ...spark })),
    rug: napping,
  };
}

/** Returns an event of the field as its log records it, given what adds it to the log. */
export function eventOf(add: (events: FieldEventLog) => void): FieldEvent {
  const events = new FieldEventLog();
  add(events);
  const heard = eventsSince(events, 0);
  const [event] = heard;
  if (!event || heard.length > 1) {
    throw new Error(`One event was asked for, not ${heard.length}.`);
  }
  return event;
}

/** Returns every record a frame's list draws, the first added first. */
export function allOf<T>(drawn: Drawn<T>): readonly Readonly<T>[] {
  return Array.from({ length: drawn.count }, (_, at) => drawn.at(at));
}

/** Returns where on the sky a thing is drawn, in widths, from its place on the canvas, to a millionth of a width. */
export function placeOf(
  { x, y, cell }: CellFit,
  drawn: Readonly<Place>,
): Place {
  return {
    x: rounded((drawn.x - x) / cell),
    y: rounded(SKY_HEIGHT - (drawn.y - y) / cell),
  };
}

/** Returns a length to a millionth, which leaves out what its way into pixels and back rounded. */
function rounded(length: number): number {
  return Math.round(length * 1e6) / 1e6;
}
