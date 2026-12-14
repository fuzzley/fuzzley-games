import { viewport } from "@fz/phaser/testing/pure";
import { beatsOf } from "../../rules/beats/beats";
import type { RestRecord } from "../../rules/game/records";
import { layoutOf } from "../board/layout";
import { PINNED_FEEL } from "./feel";
import { sampleAt } from "./sample";
import { type Timeline, timelineOf } from "./timeline";

/** A rest that placed nothing and cleared nothing. */
const STILL: RestRecord = {
  placed: [],
  dropped: 0,
  waves: [],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

/** Returns the timeline of a record on a board 400 by 300. */
function timelineFor(record: RestRecord): Timeline {
  const layout = layoutOf(viewport(400, 300, 1));
  return timelineOf(record, beatsOf(record), layout, PINNED_FEEL);
}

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
