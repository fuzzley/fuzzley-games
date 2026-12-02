import {
  type SteppedBack,
  type UndoSteps,
  stepBack,
  stepsOf,
  withStep,
} from "./undo";

/** Returns a step back from some steps, and throws where there is none. */
function backFrom(steps: UndoSteps<string>): SteppedBack<string> {
  const back = stepBack(steps);
  if (back === null) throw new Error("There was no step to step back to.");
  return back;
}

/** Returns the steps of a depth after a value has left each of some states, in order. */
function stepsThrough(
  depth: number,
  states: readonly string[],
): UndoSteps<string> {
  return states.reduce(withStep, stepsOf<string>(depth));
}

describe("stepsOf", () => {
  it("holds no step at first, keeping at most the depth it is handed", () => {
    expect(stepsOf(40)).toEqual({ depth: 40, states: [] });
  });

  it("returns them frozen, the list and all", () => {
    const steps = stepsOf(40);

    expect([Object.isFrozen(steps), Object.isFrozen(steps.states)]).toEqual([
      true,
      true,
    ]);
  });

  it.each([0, -1, 1.5, Number.NaN])(
    "throws for a depth of %d, as an undo keeps a whole number of steps, 1 or more",
    (depth) => {
      expect(() => stepsOf(depth)).toThrow(
        new RangeError(
          `An undo keeps a whole number of steps, 1 or more, not ${String(depth)}.`,
        ),
      );
    },
  );
});

describe("withStep", () => {
  it("keeps each state a value leaves, oldest first", () => {
    expect(stepsThrough(3, ["a", "b"]).states).toEqual(["a", "b"]);
  });

  it("drops the oldest once a step takes them past their depth", () => {
    expect(stepsThrough(2, ["a", "b", "c"])).toEqual({
      depth: 2,
      states: ["b", "c"],
    });
  });

  it.each([0, 1.5])(
    "throws for steps of a depth of %d, as a record written by hand can hold",
    (depth) => {
      expect(() => withStep({ depth, states: [] }, "a")).toThrow(
        new RangeError(
          `An undo keeps a whole number of steps, 1 or more, not ${String(depth)}.`,
        ),
      );
    },
  );

  it("leaves the steps it is handed as they were", () => {
    const steps = stepsThrough(3, ["a"]);

    withStep(steps, "b");

    expect(steps.states).toEqual(["a"]);
  });

  it("returns them frozen, the list and all, so rules that keep them can't change them", () => {
    const steps = stepsThrough(3, ["a"]);

    expect([Object.isFrozen(steps), Object.isFrozen(steps.states)]).toEqual([
      true,
      true,
    ]);
  });
});

describe("stepBack", () => {
  it("gives nothing to step back to before a value has left a state", () => {
    expect(stepBack(stepsOf(3))).toBeNull();
  });

  it("gives the latest state left, and the steps kept before it", () => {
    expect(stepBack(stepsThrough(3, ["a", "b"]))).toEqual({
      state: "b",
      steps: { depth: 3, states: ["a"] },
    });
  });

  it("leaves the steps it is handed as they were, frozen", () => {
    const steps = stepsThrough(3, ["a", "b"]);

    const back = backFrom(steps);

    expect({
      kept: steps.states,
      frozen: [Object.isFrozen(back), Object.isFrozen(back.steps.states)],
    }).toEqual({ kept: ["a", "b"], frozen: [true, true] });
  });
});
