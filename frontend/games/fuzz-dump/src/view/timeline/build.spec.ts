import type { RestRecord } from "../../rules/game/records";
import { sampleAt } from "./sample";
import { timelineFor } from "./testing/moments";

/** A rest that placed nothing and cleared nothing. */
const STILL: RestRecord = {
  placed: [],
  dropped: 0,
  waves: [],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

describe("timelineOf()", () => {
  it("moves no fuzzball for a rest that placed none and cleared none", () => {
    expect(timelineFor(STILL).tracks.size).toBe(0);
  });
});

describe("sampleAt()", () => {
  it("finds nothing moving, no effect and no shake in a moment that moves nothing", () => {
    const sample = sampleAt(timelineFor(STILL), 0);

    expect({
      tracks: sample.tracks.size,
      effects: sample.effects,
      shake: sample.shake,
    }).toEqual({ tracks: 0, effects: [], shake: { x: 0, y: 0 } });
  });
});
