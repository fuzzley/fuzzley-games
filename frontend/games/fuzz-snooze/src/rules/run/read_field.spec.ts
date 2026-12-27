import { RECORDED_GAMES } from "../../testing/replay";
import { type Field, layOut } from "../field/field";
import { PINNED_TUNING, type Tuning } from "../tuning";
import { STILL } from "../you/steer";
import { readField } from "./read_field";
import { savedFieldOf } from "./saved_field";
import {
  busyField,
  fieldWhere,
  fieldsOf,
  throughJson,
  withPart,
} from "./testing/kept_fields";

/** A field with at least one of everything on it, as it was kept. */
const BUSY = throughJson(savedFieldOf(busyField()));

/** A new game's field, as it was kept. */
const NEW = keptOf(layOut(7, "slow", PINNED_TUNING));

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
    joltAsked: false,
  };
}

/** Parts of a kept field, each with values no field has there, whatever the rest of it holds. */
const REFUSED: readonly (readonly [
  path: string,
  values: readonly unknown[],
])[] = [
  ["seed", [1.5, "7"]],
  ["draws", [-1]],
  ["speed", ["fast"]],
  ["nextId", [0]],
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
  ["flock.sinkSpeed", [0, null]],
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
  ["yawns.0.x", [-0.1, 9.1]],
  ["yawns.0.y", [-0.1, 14.1]],
  ["yawns.0.fromX", [-0.1, 9.1]],
  ["yawns.0.steps", [-1]],
  ["tumblers", [null]],
  ["tumblers.0.id", [0]],
  ["tumblers.0.kind", ["toad"]],
  ["tumblers.0.x", [0.4, 8.6]],
  ["tumblers.0.y", [0.4, 14.1]],
  ["tumblers.0.fromX", [0.4, 8.6]],
  ["tumblers.0.fromY", [0.4, 14.1]],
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
      for (const stood of fieldsOf(game)) {
        if (stood.steps % 89 !== 0) continue;
        expect(comparable(read(keptOf(stood)))).toEqual(asReadBack(stood));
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
    expect(() => read(withPart(BUSY, path, value))).toThrow(
      `The game state's game.field.${path} doesn't fit this build.`,
    );
  });

  it.each([
    ["column", { column: -1, row: 0 }],
    ["row", { column: 0, row: -1 }],
  ])("names the %s static comes from where there is none", (part, value) => {
    const path = "flock.sleepers.0.staticFrom";

    expect(() => read(withPart(BUSY, path, value))).toThrow(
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
    expect(() => read(withPart(BUSY, path, value))).not.toThrow();
  });
});
