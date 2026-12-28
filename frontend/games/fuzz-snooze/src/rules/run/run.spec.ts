import { type Field, layOut, steerField } from "../field/field";
import { PINNED_TUNING } from "../tuning";
import { STILL } from "../you/steer";
import {
  type Run,
  type Stage,
  catchUp,
  countsForRecords,
  createRun,
  isInProgress,
  markTuned,
  pause,
  resume,
  takeUpRun,
} from "./run";

/** What marks a run the records may keep. */
const UNMARKED = { tuned: false, reported: false };

/** Every stage a run comes to. */
const STAGES: readonly Stage[] = ["ready", "playing", "paused", "over"];

/** Returns a run at a stage. */
function runAt(stage: Stage): Run {
  return { ...UNMARKED, stage };
}

/** Returns a new game's field, waiting for the player. */
function newField(): Field {
  return layOut(7, "normal", PINNED_TUNING);
}

/** Returns a field the player has started to play. */
function fieldInPlay(): Field {
  const field = newField();
  steerField(field, { ...STILL, way: 1 });
  return field;
}

/** Returns a field stopped as you slid, a jolt asked for that no step has taken. */
function fieldMidSlide(): Field {
  const field = fieldInPlay();
  field.joltAsked = true;
  field.you.lastX = field.you.x - 0.1;
  return field;
}

/** Returns what of a field shows it is held still: that it waits, whether a jolt is still to come, and how far you are drawn on your way. */
function heldParts({ waiting, joltAsked, you }: Field): object {
  return { waiting, joltAsked, onYourWay: you.x - you.lastX };
}

/** The parts of a field held still. */
const HELD = { waiting: true, joltAsked: false, onYourWay: 0 };

/** Returns a field whose flock has landed. */
function fieldOver(): Field {
  return { ...fieldInPlay(), over: true };
}

describe("createRun", () => {
  it("waits for the first move, with the marks it is given", () => {
    expect(createRun({ tuned: true, reported: false })).toEqual({
      stage: "ready",
      tuned: true,
      reported: false,
    });
  });
});

describe("takeUpRun", () => {
  it("is paused, with the marks it was kept with, its field held still", () => {
    const marks = { tuned: false, reported: true };
    const field = fieldMidSlide();

    const run = takeUpRun(marks, field);

    expect({ run, held: heldParts(field) }).toEqual({
      run: { ...marks, stage: "paused" },
      held: HELD,
    });
  });

  it("is over where the game had ended, with its marks, its field left as it was", () => {
    const marks = { tuned: true, reported: false };
    const field = { ...fieldMidSlide(), over: true };
    const before = heldParts(field);

    const run = takeUpRun(marks, field);

    expect({ run, held: heldParts(field) }).toEqual({
      run: { ...marks, stage: "over" },
      held: before,
    });
  });
});

describe("pause", () => {
  it("pauses a run under way", () => {
    expect(pause(runAt("playing")).stage).toBe("paused");
  });

  it.each(["ready", "paused", "over"] as const)(
    "leaves a run that is %s as it is",
    (stage) => {
      const run = runAt(stage);

      expect(pause(run)).toBe(run);
    },
  );
});

describe("resume", () => {
  it("goes on with a paused run, its field held still", () => {
    const field = fieldMidSlide();

    const run = resume(runAt("paused"), field);

    expect({ stage: run.stage, held: heldParts(field) }).toEqual({
      stage: "playing",
      held: HELD,
    });
  });

  it.each(["ready", "playing", "over"] as const)(
    "leaves a run that is %s, and its field, as they are",
    (stage) => {
      const run = runAt(stage);
      const field = fieldInPlay();

      const after = resume(run, field);

      expect(after).toBe(run);
      expect(field.waiting).toBe(false);
    },
  );
});

describe("catchUp", () => {
  it("starts a new run once its field no longer waits", () => {
    expect(catchUp(runAt("ready"), fieldInPlay()).stage).toBe("playing");
  });

  it.each([
    ["ready", "waits for the first move", newField()],
    ["playing", "waits after a pause", newField()],
    ["playing", "plays on", fieldInPlay()],
  ] as const)(
    "leaves a run %s as it is while its field %s",
    (stage, _, field) => {
      const run = runAt(stage);

      expect(catchUp(run, field)).toBe(run);
    },
  );

  it("ends a run under way once the flock has landed", () => {
    expect(catchUp(runAt("playing"), fieldOver()).stage).toBe("over");
  });

  it.each(["paused", "over"] as const)(
    "leaves a run that is %s as it is, though its flock has landed",
    (stage) => {
      const run = runAt(stage);

      expect(catchUp(run, fieldOver())).toBe(run);
    },
  );
});

describe("a run's marks", () => {
  it.each([
    { tuned: true, reported: false },
    { tuned: false, reported: true },
  ])("stay %o from its first move, through a pause, to its end", (marks) => {
    const started = catchUp(createRun(marks), fieldInPlay());
    const paused = pause(started);
    const resumed = resume(paused, fieldInPlay());
    const ended = catchUp(resumed, fieldOver());

    expect([started, paused, resumed, ended]).toEqual([
      { ...marks, stage: "playing" },
      { ...marks, stage: "paused" },
      { ...marks, stage: "playing" },
      { ...marks, stage: "over" },
    ]);
  });
});

describe("markTuned", () => {
  it.each(["ready", "playing", "paused"] as const)(
    "marks a run that is %s as played on tuned numbers",
    (stage) => {
      expect(markTuned(runAt(stage))).toEqual({
        stage,
        tuned: true,
        reported: false,
      });
    },
  );

  it("leaves a run that a report brought marked so too", () => {
    const run = markTuned({ ...runAt("playing"), reported: true });

    expect(run).toEqual({ stage: "playing", tuned: true, reported: true });
  });

  it.each<[of: string, run: Run]>([
    ["marked already", { ...runAt("playing"), tuned: true }],
    ["over, played on the numbers it ended on", runAt("over")],
  ])("leaves a run as it is that is %s", (_, run) => {
    expect(markTuned(run)).toBe(run);
  });
});

describe("countsForRecords", () => {
  it("counts a run played as it was designed", () => {
    expect(countsForRecords(runAt("over"))).toBe(true);
  });

  it.each([
    { tuned: true, reported: false },
    { tuned: false, reported: true },
  ])("doesn't count a run marked %o", (marks) => {
    expect(countsForRecords({ ...marks, stage: "over" })).toBe(false);
  });
});

describe("isInProgress", () => {
  it("is so only while a run is under way or paused", () => {
    const inProgress = STAGES.filter((stage) => isInProgress(runAt(stage)));

    expect(inProgress).toEqual(["playing", "paused"]);
  });
});
