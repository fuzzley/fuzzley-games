import type { ReleasedRound } from "../../rules/reported";
import type { Run } from "../../rules/run";
import { RoundHistory } from "./round_history";

const RUN: Run<number> = {
  id: 1,
  firstLevel: 1,
  lastLevel: 3,
  level: 1,
  depth: 14,
  par: 6,
  rounds: 0,
  banked: 0,
  score: 0,
  stars: 0,
  tally: 0,
  outcome: "playing",
  ending: null,
};

function released(shot: string): ReleasedRound<number, number, string, number> {
  return { started: RUN, start: 0, shot, rules: 10, dropped: null };
}

describe("RoundHistory", () => {
  it("starts empty with no latest round", () => {
    const history = new RoundHistory<number, number, string, number>();

    expect([history.snapshot(), history.last()]).toEqual([[], null]);
  });

  it("records released rounds in order and isolates earlier snapshots", () => {
    const history = new RoundHistory<number, number, string, number>();
    const first = released("a");
    const second = released("b");

    history.record(first);
    const afterFirst = history.snapshot();
    history.record(second);

    expect([afterFirst, history.snapshot(), history.last()]).toEqual([
      [first],
      [first, second],
      second,
    ]);
  });

  it("marks only the latest round dropped without mutating earlier entries", () => {
    const history = new RoundHistory<number, number, string, number>();
    const first = released("a");
    const second = released("b");
    history.record(first);
    history.record(second);

    history.markDropped(42);

    expect([history.snapshot(), history.last(), second.dropped]).toEqual([
      [first, { ...second, dropped: 42 }],
      { ...second, dropped: 42 },
      null,
    ]);
  });

  it("ignores markDropped when no round has been recorded", () => {
    const history = new RoundHistory<number, number, string, number>();

    history.markDropped(42);

    expect([history.snapshot(), history.last()]).toEqual([[], null]);
  });

  it("clears recorded rounds and the latest round", () => {
    const history = new RoundHistory<number, number, string, number>();
    history.record(released("a"));

    history.clear();

    expect([history.snapshot(), history.last()]).toEqual([[], null]);
  });

  it("replaces recorded rounds and clears the stale latest round", () => {
    const history = new RoundHistory<number, number, string, number>();
    const kept = released("b");
    history.record(released("a"));

    history.replace([kept]);

    expect([history.snapshot(), history.last()]).toEqual([[kept], null]);
  });
});
