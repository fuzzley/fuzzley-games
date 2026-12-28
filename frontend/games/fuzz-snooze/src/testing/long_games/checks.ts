// What the rules promise of every game, each as a check of one step of it.
// The first six hold what this game leaves to others, any of which could come
// back with a change that only means to help.

import { type FieldEvent, FieldEventLog } from "../../rules/field/events";
import type { Field } from "../../rules/field/field";
import {
  NEAREST_NEIGHBOR,
  NEAREST_WALL,
  SKY_WIDTH,
} from "../../rules/field/sky";
import type { Flock, Sleeper } from "../../rules/flock/flock";
import { tumbleTellSteps } from "../../rules/hazards/tumblers";
import type { Yawn } from "../../rules/hazards/yawns";
import { stepsIn } from "../../rules/stepper";
import { playSteps } from "../field_picture";
import { NEVER } from "../field_records";

/** Keeps what the checks need of a field as a step left it, which the next step changes in place. */
export interface Seen {
  readonly flock: Flock | null;
  /** The height of the flock's bottom row, or 0 without one. */
  readonly y: number;
  readonly coming: boolean;
  /** How far the flock sank in the step, but for what its sinkers added, or null for one that had yet to come in. */
  readonly sank: number | null;
  /** Each sleeper of the flock as it was, by its id. */
  readonly sleepers: ReadonlyMap<number, Readonly<Sleeper>>;
  readonly yawns: ReadonlySet<Yawn>;
}

/** Describes a step of a game: the field as it left it, what happened in it, and what was seen before it and after. */
export interface Step {
  readonly field: Field;
  readonly events: readonly Readonly<FieldEvent>[];
  readonly before: Seen;
  readonly after: Seen;
}

/** Describes a promise of the rules. */
interface Check {
  /** What every game does, for the spec that holds it. */
  readonly says: string;
  /** Returns how a step breaks it, or null for one that keeps it. */
  readonly breach: (step: Step) => string | null;
}

/** The most a length may be off by rounding alone, in widths. */
const ROUNDING = 1e-9;

/** More steps than it takes to slide over the whole rug, drowsy, and then to push a napper awake. */
const MOST_STEPS_OUT = stepsIn(5000);

/** Every promise the long games watch. */
export const CHECKS = {
  noWall: {
    says: "keep their flocks clear of the walls",
    breach: ({ after }) => {
      const reach = SKY_WIDTH / 2 - NEAREST_WALL;
      const at = [...after.sleepers.values()].find(
        ({ x }) => Math.abs(x - SKY_WIDTH / 2) >= reach,
      );
      return at === undefined ? null : `a sleeper was at ${String(at.x)}`;
    },
  },
  evenSink: {
    says: "sink each flock evenly, sped by its sinkers alone",
    breach: ({ before, after }) => {
      if (before.sank === null || after.sank === null) return null;
      if (Math.abs(after.sank - before.sank) < ROUNDING) return null;
      return `a flock sank ${String(after.sank)}, after ${String(before.sank)}`;
    },
  },
  sameHeight: {
    says: "start every flock at the same height",
    breach: ({ field, before, after }) => {
      // A watch takes a game up with its first flock laid out already.
      const { enterY, startY } = field.tuning;
      const isNew = after.flock !== null && after.flock !== before.flock;
      const isIn = before.coming && !after.coming && after.flock !== null;
      if (isNew && after.y !== enterY) {
        return `a flock set out from ${String(after.y)}`;
      }
      if (isIn && after.y !== startY) {
        return `a flock had come in at ${String(after.y)}`;
      }
      return null;
    },
  },
  onlyFalls: {
    says: "have each tumbler only fall, and never join a flock again",
    breach: ({ field, before, after }) => {
      // Nothing falls on in the step that ends the game.
      const stray = field.tumblers.find(({ y, lastY }) =>
        field.over ? y > lastY : y >= lastY,
      );
      if (stray !== undefined) return `tumbler ${String(stray.id)} didn't fall`;
      if (after.flock !== before.flock) return null;
      const joined = [...after.sleepers.keys()].find(
        (id) => !before.sleepers.has(id),
      );
      return joined === undefined
        ? null
        : `sleeper ${String(joined)} joined a flock`;
    },
  },
  onlyYawns: {
    says: "send nothing down but the yawns of yawners that stretched for them",
    breach: ({ before, after }) => {
      const sent = [...after.yawns].filter((yawn) => !before.yawns.has(yawn));
      const ready = [...before.sleepers.values()].filter(
        ({ kind, stretching, yawnIn, staticIn: steps }) =>
          kind === "yawner" && stretching && yawnIn <= 1 && steps < 0,
      );
      if (sent.length <= ready.length) return null;
      return `${String(sent.length)} yawns set out, and ${String(ready.length)} were due`;
    },
  },
  endsByLanding: {
    says: "end as their flock lands, and never by a yawn or a bump",
    breach: ({ field, after }) => {
      const lowest = Math.min(
        ...[...after.sleepers.values()].map(({ y }) => y),
      );
      const hasLanded = !after.coming && lowest <= field.tuning.landY;
      if (field.over === hasLanded) return null;
      return field.over
        ? `the game ended with the flock at ${String(lowest)}`
        : `the game went on with the flock at ${String(lowest)}`;
    },
  },
  keptTells: {
    says: "end each stretch in a yawn and each rock in a roll, unless the sleeper leaves its flock first",
    breach: ({ field, events, before, after }) => {
      const rockSteps = tumbleTellSteps(field.tuning);
      for (const [id, was] of before.sleepers) {
        const now = after.sleepers.get(id);
        if (now === undefined || now.staticIn >= 0) continue;
        const isRocked = now.rocking === was.rocking + 1;
        if (was.rocking >= 0 && (!isRocked || now.rocking >= rockSteps)) {
          return `sleeper ${String(id)} never rolled out`;
        }
        if (!was.stretching) continue;
        const isNearer =
          now.stretching && now.yawnIn < was.yawnIn && now.yawnIn > 0;
        const hasYawned = events.some(
          ({ kind, x, y }) => kind === "yawn" && x === now.x && y === now.y,
        );
        if (!isNearer && !hasYawned)
          return `sleeper ${String(id)} never yawned`;
      }
      return null;
    },
  },
  staticArrives: {
    says: "have a jolt's static wake everyone it set out for",
    breach: ({ events, before, after }) => {
      const jolted = events.reduce(
        (sum, { kind, count }) => sum + (kind === "jolt" ? count : 0),
        0,
      );
      const woken = events.filter(({ by }) => by === "static").length;
      const due = staticIn(before).length + jolted - woken;
      const onItsWay = staticIn(after);
      if (onItsWay.length !== due) {
        return `static was on its way to ${String(onItsWay.length)}, not ${String(due)}`;
      }
      const stalled = onItsWay.find(({ id, staticIn: steps }) => {
        const was = before.sleepers.get(id)?.staticIn ?? -1;
        return was >= 0 && steps !== was - 1;
      });
      return stalled === undefined
        ? null
        : `static on its way to ${String(stalled.id)} stopped`;
    },
  },
  wayOut: {
    says: "never have you stuck between two on the rug: a push either way wakes the one there",
    breach: ({ field, events }) => {
      const { you, rug } = field;
      const near = rug.find(
        ({ x }) => Math.abs(x - you.x) < NEAREST_NEIGHBOR - ROUNDING,
      );
      if (near !== undefined) {
        return `you were at ${String(you.x)}, with a napper at ${String(near.x)}`;
      }
      const isHemmedIn =
        rug.some(({ x }) => x < you.x) && rug.some(({ x }) => x > you.x);
      if (!isHemmedIn || !events.some(({ kind }) => kind === "land")) {
        return null;
      }
      const stuck = ([-1, 1] as const).find((way) => !canPushOut(field, way));
      return stuck === undefined
        ? null
        : `no push to the ${stuck < 0 ? "left" : "right"} woke a napper from ${String(you.x)}`;
    },
  },
} as const satisfies Readonly<Record<string, Check>>;

/** Names a promise the long games watch. */
export type CheckName = keyof typeof CHECKS;

/** Returns what the checks need of a field, given what was seen of it a step before, or null as it is laid out. */
export function seenOf(field: Field, before: Seen | null): Seen {
  const { flock, yawns } = field;
  const sleepers = flock?.sleepers ?? [];
  return {
    flock,
    y: flock?.y ?? 0,
    coming: flock?.coming ?? false,
    sank: sinkSince(before, field),
    sleepers: new Map(sleepers.map((each) => [each.id, { ...each }])),
    yawns: new Set(yawns),
  };
}

/** Returns how far a field's flock has sunk since it was last seen, but for what the sinkers then in it added, or null for one that had yet to come in. */
function sinkSince(
  before: Seen | null,
  { flock, tuning }: Field,
): number | null {
  if (flock === null || before?.flock !== flock || before.coming) return null;
  const sinkers = [...before.sleepers.values()].filter(
    ({ kind }) => kind === "sinker",
  );
  return (before.y - flock.y) / (1 + tuning.sinkerBoost * sinkers.length);
}

/** Returns the sleepers static is on its way to. */
function staticIn({ sleepers }: Seen): readonly Readonly<Sleeper>[] {
  return [...sleepers.values()].filter((sleeper) => sleeper.staticIn >= 0);
}

/** Returns whether holding a way gets you past the napper there, on a copy of the rug with nothing over it. */
function canPushOut(field: Field, way: -1 | 1): boolean {
  const { you, rug, tally } = field;
  const alone: Field = {
    ...field,
    steer: { ...field.steer },
    sparksAsked: false,
    joltAsked: false,
    you: { ...you },
    flock: null,
    gap: NEVER,
    sparks: [],
    yawns: [],
    tumblers: [],
    rug: rug.map((napper) => ({ ...napper })),
    tally: { ...tally },
    events: new FieldEventLog(),
  };
  for (let step = 0; step < MOST_STEPS_OUT; step++) {
    playSteps(alone, 1, { way });
    if (alone.rug.length < rug.length) return true;
  }
  return false;
}
