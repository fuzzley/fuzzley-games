import { RECORDED_GAMES, fieldWhere, fieldsOf } from "../../testing/replay";
import { type Field, layOut, steerField } from "../field/field";
import { PINNED_TUNING, type Tuning } from "../tuning";
import { STILL } from "../you/steer";
import { misfitIn } from "./misfit";
import { readField } from "./read_field";
import { savedFieldOf } from "./saved_field";
import {
  busyField,
  partAt,
  throughJson,
  withParts,
} from "./testing/kept_fields";

/** A field with at least one of everything on it, as it was kept. */
const BUSY = throughJson(savedFieldOf(busyField()));

/** A new game's field, as it was kept. */
const NEW = keptOf(layOut(7, "slow", PINNED_TUNING));

/** A field whose sky is empty between two waves, as it was kept. */
const EMPTY_SKY = keptOf(fieldWhere(({ flock }) => flock === null));

/** A tumbler of the busy field's, as it was kept. */
const TUMBLER = partAt(BUSY, "tumblers.0");

/** The napper on the busy field's rug, as it was kept. */
const NAPPER = partAt(BUSY, "rug.0");

/** Numbers for Normal that let a field hold more than the design's do: longer waits, more sparks up at once, and a flock that comes in and sinks from higher, over the sky's top. */
const TUNED: Tuning = {
  ...PINNED_TUNING,
  staticMs: 2 * PINNED_TUNING.staticMs,
  drowsyMs: 2 * PINNED_TUNING.drowsyMs,
  wideMs: 2 * PINNED_TUNING.wideMs,
  sparkEveryMs: 2 * PINNED_TUNING.sparkEveryMs,
  sparksUp: 3 * PINNED_TUNING.sparksUp,
  joltStepMs: 2 * PINNED_TUNING.joltStepMs,
  enterY: 2 * PINNED_TUNING.enterY,
  startY: 2 * PINNED_TUNING.startY,
  waveGapMs: 2 * PINNED_TUNING.waveGapMs,
  firstYawnMs: 2 * PINNED_TUNING.firstYawnMs,
  yawnMostMs: 2 * PINNED_TUNING.yawnMostMs,
  tumbleEveryMs: 2 * PINNED_TUNING.tumbleEveryMs,
  lastGapMs: 2 * PINNED_TUNING.lastGapMs,
};

/** Returns a field as it is kept, written out as JSON and read back. */
function keptOf(field: Field): unknown {
  return throughJson(savedFieldOf(field));
}

/** Returns a field read back by the design's numbers. */
function read(kept: unknown, normal: Tuning = PINNED_TUNING): Field {
  return readField(kept, normal, "game.field");
}

/** Returns a field to compare with another: all of it, but of what happened only how much. */
function comparable({ events, ...rest }: Field): object {
  return { ...rest, events: events.latest };
}

/** Returns a field as it is to be once it is read back: as it stood, but for what starts again empty. */
function asReadBack(stood: Field): object {
  return {
    ...comparable(stood),
    events: 0,
    steer: STILL,
    sparksAsked: false,
    joltAsked: false,
  };
}

/** Parts of a kept field, each with values no field has there, whatever the rest of it holds. */
const REFUSED: readonly (readonly [
  path: string,
  values: readonly unknown[],
])[] = [
  ["seed", [1.5, "7"]],
  ["draws", [-1, 286.5]],
  ["speed", ["fast"]],
  ["nextId", [0, 221.5]],
  ["steps", [-1]],
  ["waiting", ["no"]],
  ["over", [0]],
  ["wave", [0]],
  ["score", [-10, 1.5]],
  ["gap", [-1]],
  ["you", [null]],
  ["you.x", [0.4, 8.6]],
  ["you.lastX", [0.4, 8.6]],
  ["you.drowsy", [-1]],
  ["you.wide", [-1]],
  ["you.static", [-1]],
  ["you.sparkIn", [-1]],
  ["you.pushing", [2]],
  ["flock", [[]]],
  ["flock.name", [3]],
  ["flock.sway", ["wild"]],
  ["flock.swayWidth", ["0.8"]],
  ["flock.swaySteps", [0]],
  ["flock.columns", [0]],
  ["flock.y", [null]],
  ["flock.steps", [-1]],
  ["flock.coming", [0]],
  ["flock.low", [0]],
  ["flock.sinkSpeed", [0, "0.5"]],
  ["flock.tumbleIn", [0.5]],
  ["flock.lastIn", [0.5]],
  ["flock.sleepers", [{}]],
  ["flock.sleepers.0.x", [0.4, 8.6]],
  ["flock.sleepers.0.y", [null]],
  ["flock.sleepers.0.lastX", [null]],
  ["flock.sleepers.0.lastY", [null]],
  ["flock.sleepers.0.id", [0]],
  ["flock.sleepers.0.kind", ["toad"]],
  ["flock.sleepers.0.column", [-1]],
  ["flock.sleepers.0.row", [-1]],
  ["flock.sleepers.0.sparks", [0]],
  ["flock.sleepers.0.stirring", [0]],
  ["flock.sleepers.0.yawnIn", [-1]],
  ["flock.sleepers.0.stretching", [0]],
  ["flock.sleepers.0.rocking", [-2]],
  ["flock.sleepers.0.staticIn", [-2, 0]],
  ["flock.sleepers.0.staticFrom", [3]],
  ["sparks", [null]],
  ["sparks.0.x", [0.4, 8.6]],
  ["sparks.0.y", [0.9, null]],
  ["sparks.0.lastX", [null]],
  ["sparks.0.lastY", [null]],
  ["yawns", [null]],
  ["yawns.0.x", [null]],
  ["yawns.0.y", [-0.1, null]],
  ["yawns.0.fromX", [-0.1, 9.1]],
  ["yawns.0.steps", [-1]],
  ["tumblers", [null]],
  ["tumblers.0.id", [0]],
  ["tumblers.0.kind", ["toad"]],
  ["tumblers.0.x", [0.4, 8.6]],
  ["tumblers.0.y", [0.4, null]],
  ["tumblers.0.fromX", [0.4, 8.6]],
  ["tumblers.0.fromY", [0.4, null]],
  ["tumblers.0.toX", [0.4, 8.6]],
  ["tumblers.0.fallSteps", [0]],
  ["tumblers.0.steps", [-1]],
  ["tumblers.0.side", [0]],
  ["rug", [null]],
  ["rug.0.id", [0]],
  ["rug.0.kind", ["toad"]],
  ["rug.0.x", [0.4, 8.6]],
  ["rug.0.pushed", [-1]],
  ["tally", [null]],
  ["tally.drowsy", [-1]],
  ["tally.jolts", [-1]],
  ["tally.joltWakes", [-1]],
  ["tally.landed", [-1]],
  ["tally.pushed", [-1]],
  ["tally.woken", [-1]],
  ["tally.sparks", [-1]],
  ["tally.met", [-1]],
  ["tally.slid", [-0.1, null]],
  ["tally.naps", [1]],
];

/** Parts of the busy field that no game comes to beside the rest of it, each with what has become of it and the part named for it. */
const MISFITS: readonly (readonly [
  part: string,
  how: string,
  changes: Readonly<Record<string, unknown>>,
])[] = [
  ["draws", "fewer than the sleepers that have come", { draws: 219 }],
  ["tally.met", "more than the sparks sent up", { "tally.met": 234 }],
  ["gap", "running with a flock on the sky", { gap: 5 }],
  [
    "over",
    "so with no one left in the flock to land",
    { over: true, "flock.sleepers": [] },
  ],
  ["nextId", "no more than the flock came with", { nextId: 21 }],
  ["flock.sleepers.0", "of another wave than this", { wave: 15 }],
  ["flock.columns", "another flock's", { "flock.columns": 6 }],
  [
    "flock.sleepers.0",
    "with an id from an earlier flock",
    { "flock.sleepers.0.id": 199 },
  ],
  [
    "flock.sleepers.0",
    "with an id yet to be given",
    { "flock.sleepers.0.id": 221 },
  ],
  [
    "flock.sleepers.1",
    "with the id of one beside it",
    { "flock.sleepers.1.id": 203, "flock.sleepers.1.kind": "deep" },
  ],
  ["tumblers.0", "with an id from an earlier flock", { "tumblers.0.id": 199 }],
  [
    "tumblers.0",
    "with the id of one still in the flock",
    { "tumblers.0.id": 206 },
  ],
  [
    "rug.0",
    "with the id of one in the air",
    { "rug.0.id": 200, "rug.0.kind": "yawner" },
  ],
  [
    "flock.sleepers.0",
    "of another kind than came",
    { "flock.sleepers.0.kind": "light" },
  ],
  ["tumblers.0", "of another kind than came", { "tumblers.0.kind": "light" }],
  ["rug.0", "of another kind than came", { "rug.0.kind": "light" }],
  [
    "flock.sleepers.0",
    "in another column than it came in",
    { "flock.sleepers.0.column": 2 },
  ],
  [
    "flock.sleepers.0",
    "in another row than it came in",
    { "flock.sleepers.0.row": 1 },
  ],
  [
    "flock.sleepers.0",
    "with more sparks to go than its kind takes",
    { "flock.sleepers.0.sparks": 3, "flock.sleepers.0.stirring": false },
  ],
  [
    "flock.sleepers.0",
    "not stirring, though a spark has reached it",
    { "flock.sleepers.0.stirring": false },
  ],
  [
    "flock.sleepers.0",
    "stirring, though no spark has reached it",
    { "flock.sleepers.0.sparks": 2 },
  ],
  [
    "flock.sleepers.0",
    "stretching, though no yawner",
    { "flock.sleepers.0.stretching": true },
  ],
  [
    "flock.sleepers.0",
    "with a place static comes from and none on its way",
    { "flock.sleepers.0.staticFrom": { column: 3, row: 1 } },
  ],
  [
    "flock.sleepers.0",
    "with static on its way from one of another kind",
    {
      "flock.sleepers.0.staticIn": 5,
      "flock.sleepers.0.staticFrom": { column: 2, row: 1 },
    },
  ],
  [
    "flock.sleepers.0",
    "with static on its way from where no one came",
    {
      "flock.sleepers.0.staticIn": 5,
      "flock.sleepers.0.staticFrom": { column: 3, row: 3 },
    },
  ],
  ["tumblers.0", "with no way left to fall", { "tumblers.0.steps": 91 }],
  ["rug", "with a napper nearer you than side by side", { "rug.0.x": 4.2 }],
  [
    "rug",
    "with two nappers nearer than side by side",
    {
      "rug.1": { id: 214, kind: "tumbler", x: 2.5, pushed: 0 },
    },
  ],
];

/** The most each part of a kept field is, by the design's numbers at Slow, that those numbers bound. */
const MOST_AT_SLOW: readonly (readonly [path: string, most: number])[] = [
  ["you.static", 720],
  ["you.drowsy", 72],
  ["you.wide", 90],
  ["you.sparkIn", 18],
  ["flock.y", 14.6],
  ["flock.tumbleIn", 480],
  ["flock.lastIn", 36],
  ["flock.sleepers.0.yawnIn", 760],
  // A step more than 4 for each of the flock's 14.
  ["flock.sleepers.0.staticIn", 57],
];

describe("readField", () => {
  it.each<[of: string, field: () => Field]>([
    ["with one of everything on it", busyField],
    ["whose sky is empty", () => fieldWhere(({ flock }) => flock === null)],
    ["that is over", () => fieldWhere(({ over }) => over)],
    ["that waits for its first move", () => layOut(7, "slow", PINNED_TUNING)],
    [
      "with static on its way from sleeper to sleeper",
      () =>
        fieldWhere(
          ({ flock }) =>
            flock?.sleepers.some(({ staticFrom }) => staticFrom !== null) ??
            false,
        ),
    ],
  ])("reads back a field %s as it stood", (_, field) => {
    const stood = field();

    expect(comparable(read(keptOf(stood)))).toEqual(asReadBack(stood));
  });

  it.each(RECORDED_GAMES)(
    "reads back $player's recorded game at $speed as it stood, at one step in 89",
    (game) => {
      for (const stood of fieldsOf(game, PINNED_TUNING)) {
        if (stood.steps % 89 !== 0) continue;
        expect(comparable(read(keptOf(stood)))).toEqual(asReadBack(stood));
      }
    },
  );

  it.each(RECORDED_GAMES)(
    "finds nothing amiss with $player's recorded game at $speed, at one step in 7",
    (game) => {
      const amiss = new Set<string | null>();

      for (const field of fieldsOf(game, PINNED_TUNING)) {
        if (field.steps % 7 === 0) amiss.add(misfitIn(field));
      }

      expect([...amiss]).toEqual([null]);
    },
  );

  it.each(RECORDED_GAMES)(
    "takes a field $player's presses at $speed come to on other numbers, at one step in 89",
    (game) => {
      for (const stood of fieldsOf(game, TUNED)) {
        if (stood.steps % 89 !== 0) continue;
        expect(() => read(keptOf(stood))).not.toThrow();
      }
    },
  );

  it("works its numbers out from its speed and those handed in", () => {
    const field = read(NEW, { ...PINNED_TUNING, slideSpeed: 5 });

    expect(field.tuning).toEqual({
      ...PINNED_TUNING,
      slideSpeed: 5,
      pace: 0.75,
    });
  });

  it("gives each field it reads back a steering of its own", () => {
    const [steered, other] = [read(NEW), read(NEW)];

    steerField(steered, { ...STILL, way: 1 });

    expect(other.steer.way).toBe(0);
  });

  it("names a field that is none by the path it was given", () => {
    expect(() => readField(null, PINNED_TUNING, "game.field")).toThrow(
      "The game state's game.field doesn't fit this build.",
    );
  });

  it.each(
    REFUSED.flatMap(([path, values]) =>
      values.map((value): [string, unknown] => [path, value]),
    ),
  )("names %s where it is %j", (path, value) => {
    expect(() => read(withParts(BUSY, { [path]: value }))).toThrow(
      `The game state's game.field.${path} doesn't fit this build.`,
    );
  });

  it.each([
    ["column", { column: -1, row: 0 }],
    ["row", { column: 0, row: -1 }],
  ])("names the %s static comes from where there is none", (part, value) => {
    const path = "flock.sleepers.0.staticFrom";

    expect(() => read(withParts(BUSY, { [path]: value }))).toThrow(
      `The game state's game.field.${path}.${part} doesn't fit this build.`,
    );
  });

  it.each<[path: string, value: unknown]>([
    ["sparks.0.x", 0.5],
    ["sparks.0.x", 8.5],
    ["sparks.0.y", 1],
    ["tally.slid", 0],
    ["flock.sleepers.0.rocking", 0],
    ["flock.sleepers.0.staticIn", 1],
    ["flock.tumbleIn", -1],
    ["flock.lastIn", -1],
    ["flock.sleepers", []],
  ])("takes %s at its farthest, %j", (path, value) => {
    expect(() => read(withParts(BUSY, { [path]: value }))).not.toThrow();
  });

  it.each<[path: string, value: number]>([
    ["yawns.0.x", -0.2],
    ["yawns.0.x", 9.2],
    ["yawns.0.y", 26],
    ["tumblers.0.y", 26],
    ["tumblers.0.fromY", 26],
  ])(
    "takes %s off the sky, at %d, where tuned numbers put it",
    (path, value) => {
      const field = read(withParts(BUSY, { [path]: value }));

      expect(partAt(field, path)).toBe(value);
    },
  );

  it.each(MISFITS)("names %s where it is %s", (part, _, changes) => {
    expect(() => read(withParts(BUSY, changes))).toThrow(
      `The game state's game.field.${part} doesn't fit this build.`,
    );
  });

  it.each<[part: string, how: string, changes: Record<string, unknown>]>([
    ["gap", "none with no flock on the sky", { gap: 0 }],
    ["over", "so with no flock to land", { over: true }],
    ["tumblers", "there with no flock on the sky", { tumblers: [TUMBLER] }],
    ["rug", "slept on with no flock on the sky", { rug: [NAPPER] }],
  ])("names %s where it is %s", (part, _, changes) => {
    expect(() => read(withParts(EMPTY_SKY, changes))).toThrow(
      `The game state's game.field.${part} doesn't fit this build.`,
    );
  });

  it.each<[of: string, changes: Record<string, unknown>]>([
    ["whose seed is below 0", { seed: -7 }],
    ["with a draw for each sleeper that has come", { draws: 220 }],
    ["whose every spark met someone", { "tally.met": 233 }],
    ["whose yawner stretches", { "flock.sleepers.1.stretching": true }],
    [
      "with static on its way from one that has woken",
      {
        "flock.sleepers.0.staticIn": 5,
        "flock.sleepers.0.staticFrom": { column: 3, row: 1 },
      },
    ],
    ["whose tumbler has a step left to fall", { "tumblers.0.steps": 90 }],
    ["with you against a napper", { "you.x": 5, "rug.0.x": 4 + 1e-12 }],
  ])("reads back a field %s", (_, changes) => {
    expect(() => read(withParts(BUSY, changes))).not.toThrow();
  });

  it.each(MOST_AT_SLOW)(
    "cuts %s to %d, the most the numbers come to",
    (path, most) => {
      const field = read(withParts(NEW, { [path]: most + 1 }));

      expect(partAt(field, path)).toBe(most);
    },
  );

  it("takes what a flock is called, and how it sways, from its wave", () => {
    const kept = withParts(BUSY, {
      "flock.name": "Snore choir",
      "flock.sway": "counter",
      "flock.swayWidth": 0.5,
    });

    expect(read(kept).flock).toEqual(read(BUSY).flock);
  });

  it("cuts the time to the next flock to all of it", () => {
    expect(read(withParts(EMPTY_SKY, { gap: 97 })).gap).toBe(96);
  });

  it("cuts to the numbers handed in, not to those it was kept on", () => {
    const kept = withParts(NEW, { "you.drowsy": 72 });

    const { you } = read(kept, { ...PINNED_TUNING, drowsyMs: 1000 });

    expect(you.drowsy).toBe(60);
  });

  it("puts the flock's sleepers where it has them, wherever they were kept", () => {
    const moved = { "flock.sleepers.0.x": 1, "flock.sleepers.0.y": -7 };

    const { flock } = read(withParts(BUSY, moved));

    expect(flock).toEqual(read(BUSY).flock);
  });
});
