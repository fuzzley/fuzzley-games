// Each check of the long games, on steps made by hand that do what the rules
// never would.

import { itemAt } from "@fz/core/records";
import type { Field } from "../../rules/field/field";
import type { Flock, Sleeper } from "../../rules/flock/flock";
import { builtField } from "../built_field";
import { fieldFrom } from "../field_picture";
import type { CheckName } from "./checks";
import { GameWatch } from "./long_games";

/** Does to a field what a step of rules that broke a promise might. */
type FalseStep = (field: Field) => void;

/** Returns a field with a yawner, a light sleeper and a tumbler asleep in its flock, a tumbler and a yawn in the air and a napper to each side of you. */
function oneOfEach(): Field {
  return fieldFrom([
    "..y.s.t..",
    ".........",
    ".S.....o.",
    ".........",
    "...s@s...",
  ]);
}

/** Returns the flock on a field. */
function flockOn({ flock }: Field): Flock {
  if (flock === null) throw new Error("No flock is on the field.");
  return flock;
}

/** Returns the yawner, the first of the flock. */
function yawnerOn(field: Field): Sleeper {
  return itemAt(flockOn(field).sleepers, 0);
}

/** Has a field's flock sink by a length. */
function sink(by: number): FalseStep {
  return (field) => {
    flockOn(field).y -= by;
  };
}

/** Adds a yawn to a field. */
const sendYawn: FalseStep = ({ yawns }) => {
  yawns.push(...builtField({ yawns: [{ x: 2.5, y: 4 }] }).yawns);
};

/** Returns the promises some false steps break of a field, watched from as it is once it has been made ready for them. */
function brokenBy(
  steps: readonly FalseStep[],
  ready: FalseStep = () => undefined,
): readonly CheckName[] {
  const field = oneOfEach();
  // As it falls in every step.
  itemAt(field.tumblers, 0).lastY = 99;
  ready(field);
  const watch = new GameWatch(field, "A game");
  for (const step of steps) {
    step(field);
    watch.stepped();
  }
  return [...watch.breaches.keys()];
}

describe("the long games' checks", () => {
  it.each<{ what: string; step: FalseStep }>([
    { what: "that changes nothing", step: () => undefined },
    {
      what: "that ends the game as one lands and another rolls out",
      step: (field) => {
        const tumbler = itemAt(field.tumblers, 0);
        tumbler.lastY = tumbler.y + 0.01;
        yawnerOn(field).y = field.tuning.landY;
        field.over = true;
      },
    },
  ])("find nothing in a step $what", ({ step }) => {
    expect(brokenBy([step])).toEqual([]);
  });

  it.each<{
    check: CheckName;
    what: string;
    ready?: FalseStep;
    steps: readonly FalseStep[];
  }>([
    {
      check: "noWall",
      what: "a sleeper at a wall",
      steps: [
        (field) => {
          yawnerOn(field).x = 0.5;
        },
      ],
    },
    {
      check: "evenSink",
      what: "a flock that sinks faster than it did",
      steps: [sink(0.01), sink(0.011)],
    },
    {
      check: "evenSink",
      what: "a flock that sinks no slower once its sinker is gone",
      ready: (field) => {
        flockOn(field).sleepers.push({
          ...yawnerOn(field),
          id: 99,
          kind: "sinker",
        });
      },
      steps: [
        (field) => {
          sink(0.01)(field);
          flockOn(field).sleepers.pop();
        },
        sink(0.01),
      ],
    },
    {
      check: "sameHeight",
      what: "a flock that sets out lower",
      steps: [
        (field) => {
          field.flock = { ...flockOn(field), y: 14, coming: true };
        },
      ],
    },
    {
      check: "sameHeight",
      what: "a flock that comes in too far",
      ready: (field) => {
        flockOn(field).coming = true;
      },
      steps: [
        (field) => {
          Object.assign(flockOn(field), { y: 8.9, coming: false });
        },
      ],
    },
    {
      check: "onlyFalls",
      what: "a tumbler that hangs in the air",
      steps: [
        ({ tumblers }) => {
          const tumbler = itemAt(tumblers, 0);
          tumbler.lastY = tumbler.y;
        },
      ],
    },
    {
      check: "onlyFalls",
      what: "a tumbler back in its flock",
      steps: [
        (field) => {
          const [tumbler] = field.tumblers.splice(0);
          flockOn(field).sleepers.push({
            ...yawnerOn(field),
            id: tumbler?.id ?? 0,
          });
        },
      ],
    },
    { check: "onlyYawns", what: "a yawn from no one", steps: [sendYawn] },
    {
      check: "onlyYawns",
      what: "a yawn from no one as a yawner waits for its static",
      ready: (field) => {
        Object.assign(yawnerOn(field), {
          stretching: true,
          yawnIn: 1,
          staticIn: 4,
        });
      },
      steps: [
        (field) => {
          sendYawn(field);
          yawnerOn(field).staticIn = 3;
        },
      ],
    },
    {
      check: "onlyYawns",
      what: "a yawn before its yawner's stretch is over",
      ready: (field) => {
        Object.assign(yawnerOn(field), { stretching: true, yawnIn: 2 });
      },
      steps: [
        (field) => {
          sendYawn(field);
          yawnerOn(field).yawnIn = 1;
        },
      ],
    },
    {
      check: "endsByLanding",
      what: "a game over with the flock in the air",
      steps: [
        (field) => {
          itemAt(field.tumblers, 0).lastY = itemAt(field.tumblers, 0).y;
          field.over = true;
        },
      ],
    },
    {
      check: "endsByLanding",
      what: "a game that goes on with the flock landed",
      steps: [
        (field) => {
          yawnerOn(field).y = field.tuning.landY;
        },
      ],
    },
    {
      check: "keptTells",
      what: "a stretch that ends in no yawn",
      ready: (field) => {
        Object.assign(yawnerOn(field), { stretching: true, yawnIn: 1 });
      },
      steps: [
        (field) => {
          Object.assign(yawnerOn(field), { stretching: false, yawnIn: 300 });
        },
      ],
    },
    {
      check: "keptTells",
      what: "a stretch that stands still",
      ready: (field) => {
        Object.assign(yawnerOn(field), { stretching: true, yawnIn: 9 });
      },
      steps: [() => undefined],
    },
    {
      check: "keptTells",
      what: "a stretch that goes on past its yawn",
      ready: (field) => {
        Object.assign(yawnerOn(field), { stretching: true, yawnIn: 1 });
      },
      steps: [
        (field) => {
          yawnerOn(field).yawnIn = 0;
        },
      ],
    },
    {
      check: "keptTells",
      what: "a rock that stops",
      ready: (field) => {
        yawnerOn(field).rocking = 9;
      },
      steps: [
        (field) => {
          yawnerOn(field).rocking = -1;
        },
      ],
    },
    {
      check: "keptTells",
      what: "a rock that goes on past its roll",
      ready: (field) => {
        yawnerOn(field).rocking = 47;
      },
      steps: [
        (field) => {
          yawnerOn(field).rocking = 48;
        },
      ],
    },
    {
      check: "staticArrives",
      what: "a sleeper gone before its static reached it",
      ready: (field) => {
        yawnerOn(field).staticIn = 4;
      },
      steps: [
        (field) => {
          flockOn(field).sleepers.shift();
        },
      ],
    },
    {
      check: "staticArrives",
      what: "a jolt whose static sets out for fewer than it said",
      steps: [
        ({ events, you }) => {
          events.addJolt({ x: you.x, y: 1 }, 1);
        },
      ],
    },
    {
      check: "staticArrives",
      what: "static that stops on its way",
      ready: (field) => {
        yawnerOn(field).staticIn = 4;
      },
      steps: [() => undefined],
    },
    {
      check: "wayOut",
      what: "a napper in your place",
      steps: [
        ({ you }) => {
          you.x += 0.1;
        },
      ],
    },
    {
      check: "wayOut",
      what: "two nappers no push wakes",
      ready: (field) => {
        field.tuning = { ...field.tuning, pushMs: 60_000 };
      },
      steps: [
        ({ events }) => {
          events.addSleeper("land", { x: 5.5, y: 0.5 }, "light");
        },
      ],
    },
  ])("find $what", ({ check, ready, steps }) => {
    expect(brokenBy(steps, ready)).toEqual([check]);
  });
});

describe("GameWatch", () => {
  it("keeps the first step that breaks a promise, and says the game, the step and how", () => {
    const field = fieldFrom(["....s....", ".........", "....@...."]);
    const watch = new GameWatch(field, "New from seed 7 at slow");
    const toWall: FalseStep = ({ flock }) => {
      field.steps += 1;
      flock?.sleepers.forEach((sleeper) => {
        sleeper.x = 0.25;
      });
    };

    for (let step = 0; step < 3; step++) {
      toWall(field);
      watch.stepped();
    }

    expect([...watch.breaches]).toEqual([
      ["noWall", "New from seed 7 at slow, step 1: a sleeper was at 0.25"],
    ]);
  });
});
