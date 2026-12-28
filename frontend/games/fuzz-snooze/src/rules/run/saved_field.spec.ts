import { keysOf, pick } from "@fz/core/records";
import { playSteps } from "../../testing/field_picture";
import { fieldWhere } from "../../testing/replay";
import type { Field } from "../field/field";
import { type SavedField, savedFieldOf } from "./saved_field";
import { busyField } from "./testing/kept_fields";

/**
 * Whether each part of a field is kept. The compiler holds it to every part
 * a field has, so one a field gains is kept, or left out on purpose, here.
 */
const IS_KEPT: Readonly<Record<keyof Field, boolean>> = {
  seed: true,
  draws: true,
  speed: true,
  nextId: true,
  steps: true,
  waiting: true,
  over: true,
  wave: true,
  score: true,
  you: true,
  flock: true,
  gap: true,
  sparks: true,
  yawns: true,
  tumblers: true,
  rug: true,
  tally: true,
  // Empty again as the game is taken up.
  events: false,
  steer: false,
  sparksAsked: false,
  joltAsked: false,
  // Worked out again from the speed.
  tuning: false,
};

/** The parts of a field that are kept. */
const KEPT = keysOf(IS_KEPT).filter((part) => IS_KEPT[part]);

/** The parts of a field that play changes in place. */
const CHANGED_IN_PLACE = [
  "you",
  "flock",
  "sparks",
  "yawns",
  "tumblers",
  "rug",
  "tally",
] as const satisfies readonly (keyof SavedField)[];

describe("savedFieldOf", () => {
  it("keeps every part of a field as it stands, but those left out on purpose", () => {
    const field = busyField();

    expect(savedFieldOf(field)).toEqual(pick(field, KEPT));
  });

  it("keeps no flock where the sky is empty", () => {
    const field = fieldWhere(({ flock }) => flock === null);

    expect(savedFieldOf(field).flock).toBeNull();
  });

  it.each(CHANGED_IN_PLACE)(
    "keeps %s as it stood, whatever play does to it next",
    (part) => {
      const field = busyField();
      const stood = structuredClone(field[part]);

      const saved = savedFieldOf(field);
      playSteps(field, 60, { way: -1, sparks: true });

      expect(field[part]).not.toEqual(stood);
      expect(saved[part]).toEqual(stood);
    },
  );
});
