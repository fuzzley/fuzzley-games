import { viewport } from "@fz/phaser/testing/pure";
import type { RestRecord } from "../../rules/game/records";
import { stepOf } from "../../rules/play/steps";
import { layoutOf } from "../board/layout";
import { PINNED_FEEL } from "./feel";
import { momentOf, sampleOfMoment } from "./moment";
import { playMsOf } from "./play_ms";
import { AT_REST } from "./sample";

/** A rest that placed one fuzzball and cleared nothing. */
const ONE: RestRecord = {
  placed: [{ at: { x: 3, y: 15 }, cell: { kind: "red", id: 1 } }],
  dropped: 0,
  waves: [],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

const LAYOUT = layoutOf(viewport(400, 300, 1));

describe("momentOf()", () => {
  it("starts a rest's moment at its step", () => {
    const moment = momentOf(
      { type: "rested", record: ONE, at: stepOf(900), busyUntil: stepOf(1300) },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(moment?.startMs).toBe(playMsOf(900));
  });

  it("starts a shake's moment at its step", () => {
    const moment = momentOf(
      {
        type: "shook",
        record: {
          falls: [],
          rows: [],
          cleared: [],
          settle: [],
          score: 0,
          holesBefore: 0,
        },
        at: stepOf(400),
        busyUntil: stepOf(700),
      },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(moment?.startMs).toBe(playMsOf(400));
  });

  it("makes no moment of a clump's move", () => {
    expect(momentOf({ type: "moved", by: 1 }, LAYOUT, PINNED_FEEL)).toBeNull();
  });
});

describe("sampleOfMoment()", () => {
  it("leaves the board at rest with no moment", () => {
    expect(sampleOfMoment(null, playMsOf(1000))).toBe(AT_REST);
  });
});
