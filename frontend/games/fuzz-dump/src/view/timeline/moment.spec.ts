import { viewport } from "@fz/phaser/testing/pure";
import { assert } from "vitest";
import { nodOffMs } from "../../rules/beats/beats";
import type { RestRecord } from "../../rules/game/records";
import type { Command } from "../../rules/play/commands";
import type { PlayEvent } from "../../rules/play/events";
import { playOf } from "../../rules/play/play";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import { emptyTray, placeAt } from "../../rules/tray/tray";
import { type SceneName, gameOfScene } from "../../testing/scenes";
import { layoutOf } from "../board/layout";
import { PINNED_FEEL } from "./feel";
import { type Moment, isMomentOver, momentOf, sampleOfMoment } from "./moment";
import { type PlayMs, playMsAtStep, playMsOf } from "./play_ms";
import { AT_REST, type TimelineSample } from "./sample";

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

/** A shake at step 400 that moved nothing, busy until step 700. */
const SHOOK = {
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
  timing: PINNED_TIMING,
} as const;

describe("momentOf()", () => {
  it("starts a rest's moment at its step", () => {
    const moment = momentOf(
      {
        type: "rested",
        record: ONE,
        at: stepOf(900),
        busyUntil: stepOf(1300),
        timing: PINNED_TIMING,
      },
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
        timing: PINNED_TIMING,
      },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(moment?.startMs).toBe(playMsOf(400));
  });

  it("stands a shake's still fuzzballs on end from the tray it is handed", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 2, y: 15 }, { kind: "green", id: 7 });

    const moment = momentOf(SHOOK, LAYOUT, PINNED_FEEL, tray);

    expect(sampleOfMoment(moment, playMsOf(500)).tracks.get(7)?.look.lift).toBe(
      1,
    );
  });

  it("moves only the fuzzballs a shake's record names without a tray", () => {
    const moment = momentOf(SHOOK, LAYOUT, PINNED_FEEL);

    expect(moment?.timeline.tracks.size).toBe(0);
  });

  it("makes no moment of a clump's move", () => {
    expect(momentOf({ type: "moved", by: 1 }, LAYOUT, PINNED_FEEL)).toBeNull();
  });

  it("makes no moment of a game's end the last rest plays", () => {
    const over = {
      type: "over",
      at: stepOf(400),
      byRest: true,
      timing: PINNED_TIMING,
    } as const;

    expect(momentOf(over, LAYOUT, PINNED_FEEL)).toBeNull();
  });

  it("nods the tray it is handed off from the game's end, its step, as the end's own moment", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 0, y: 15 }, { kind: "green", id: 7 });

    const moment = momentOf(
      { type: "over", at: stepOf(400), byRest: false, timing: PINNED_TIMING },
      LAYOUT,
      PINNED_FEEL,
      tray,
    );

    const faceAt = (ms: number): string | undefined =>
      sampleOfMoment(moment, playMsOf(ms)).tracks.get(7)?.face;
    expect({
      startMs: moment?.startMs,
      endMs: moment?.timeline.endMs,
      faces: [faceAt(400), faceAt(400 + nodOffMs(PINNED_TIMING))],
    }).toEqual({
      startMs: playMsOf(400),
      endMs: nodOffMs(PINNED_TIMING),
      faces: ["rest", "sleepy"],
    });
  });
});

describe("a moment played by a tuned timing", () => {
  /** A timing whose every beat is far from the pinned one's, so a moment placed by the pinned timing in its place shows. */
  const TUNED: Timing = {
    ...PINNED_TIMING,
    firstWaveAfterMs: 500,
    sparkSquareMs: 100,
    frizzHoldMs: 300,
    hopMs: 700,
    beforeFallMs: 11,
    groupFallMsByRows: PINNED_TIMING.groupFallMsByRows.map((ms) => ms * 7),
    betweenWavesMs: 900,
    entryMs: 7,
    rattleMs: 2000,
    letGoWithinMs: 3000,
    afterTumbleMs: 13,
    nodOffSquareMs: 10,
    nodOffTailMs: 3,
  };

  /** Describes when a moment's pile is at rest, as the rules keep it busy, and when its timeline is over, each in play. */
  interface RestAndOver {
    readonly rest: number;
    readonly over: number;
  }

  /**
   * Returns when the pile is at rest after the rest or shake a play of one
   * of the design's boards by a timing logs, a command taken at its first
   * step, and when the moment it plays as is over.
   */
  function restAndOver(
    name: SceneName,
    command: Command,
    timing: Timing,
  ): RestAndOver {
    const play = playOf(gameOfScene(name), timing);
    const heard: PlayEvent[] = [];
    play.advance(1, { commands: [command] }, ({ event }) => {
      heard.push(event);
    });
    const event = heard.find(
      ({ type }) => type === "rested" || type === "shook",
    );
    assert(
      event?.type === "rested" || event?.type === "shook",
      `Nothing came to rest or shook on ${name}.`,
    );
    const moment = momentOf(event, LAYOUT, PINNED_FEEL, play.field.game.tray);
    assert(moment !== null);
    return {
      rest: playMsAtStep(event.busyUntil),
      over: moment.startMs + moment.timeline.endMs,
    };
  }

  it("lands a chain's last fall a wave's gap and the entry before the pile, busy by the same timing, is at rest", () => {
    const { rest, over } = restAndOver("a-chain", { type: "drop" }, TUNED);

    expect(rest - over).toBe(TUNED.betweenWavesMs + TUNED.entryMs);
  });

  it("lands the last fall of the rows a shake fills a wave's gap and the entry before the pile, busy by the same timing, is at rest", () => {
    const { rest, over } = restAndOver("the-shake", { type: "shake" }, TUNED);

    expect(rest - over).toBe(TUNED.betweenWavesMs + TUNED.entryMs);
  });

  it("nods off a game's last rest from when the pile, busy by the same timing, is at rest", () => {
    const { rest, over } = restAndOver("game-over", { type: "drop" }, TUNED);

    expect(over - rest).toBe(nodOffMs(TUNED));
  });

  it("nods off a game's end no rest plays by the timing the end carries", () => {
    const moment = momentOf(
      { type: "over", at: stepOf(400), byRest: false, timing: TUNED },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(moment?.timeline.endMs).toBe(nodOffMs(TUNED));
  });
});

describe("sampleOfMoment()", () => {
  it("leaves the board at rest with no moment", () => {
    expect(sampleOfMoment(null, playMsOf(1000))).toBe(AT_REST);
  });
});

describe("isMomentOver()", () => {
  /** Returns the moment the clump in play on one of the design's boards plays as, dropped at the game's first step. */
  function droppedOn(name: SceneName): Moment {
    const play = playOf(gameOfScene(name), PINNED_TIMING);
    const moments: Moment[] = [];
    play.advance(1, { commands: [{ type: "drop" }] }, ({ event }) => {
      const moment = momentOf(event, LAYOUT, PINNED_FEEL, play.field.game.tray);
      if (moment !== null) moments.push(moment);
    });
    const [moment] = moments;
    assert(moment !== undefined, `Nothing came to rest on ${name}.`);
    return moment;
  }

  /** Returns the time of play so many milliseconds after a moment's end. */
  function pastItsEnd(moment: Moment, ms: number): PlayMs {
    return playMsOf(moment.startMs + moment.timeline.endMs + ms);
  }

  /** Returns how a moment stands at the first 10 ms from its start at which a fuzzball moves and an effect plays. */
  function busySample(moment: Moment): TimelineSample {
    for (let ms = 0; ms < moment.timeline.endMs; ms += 10) {
      const sample = sampleOfMoment(moment, playMsOf(moment.startMs + ms));
      if (sample.tracks.size > 0 && sample.effects.length > 0) return sample;
    }
    throw new Error("No fuzzball moved while an effect played.");
  }

  it("is not over before its end, though nothing of it moves or plays", () => {
    const moment = droppedOn("a-row");

    expect(isMomentOver(moment, AT_REST, pastItsEnd(moment, -1))).toBe(false);
  });

  it("is over past its end once nothing of it moves or plays", () => {
    const moment = droppedOn("a-row");
    const now = pastItsEnd(moment, 5000);

    expect(isMomentOver(moment, sampleOfMoment(moment, now), now)).toBe(true);
  });

  it("is not over at its end while an effect of it still plays", () => {
    const moment = droppedOn("a-row");
    const sample = { ...AT_REST, effects: busySample(moment).effects };

    expect(isMomentOver(moment, sample, pastItsEnd(moment, 0))).toBe(false);
  });

  it("is not over at its end while a fuzzball it moves still moves", () => {
    const moment = droppedOn("a-row");
    const sample = { ...AT_REST, tracks: busySample(moment).tracks };

    expect(isMomentOver(moment, sample, pastItsEnd(moment, 0))).toBe(false);
  });

  it("is over at its end while it holds the pile asleep", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 0, y: 15 }, { kind: "green", id: 7 });
    const moment = momentOf(
      { type: "over", at: stepOf(400), byRest: false, timing: PINNED_TIMING },
      LAYOUT,
      PINNED_FEEL,
      tray,
    );
    assert(moment !== null);
    const now = pastItsEnd(moment, 0);
    const sample = sampleOfMoment(moment, now);

    expect({
      held: sample.tracks.has(7),
      over: isMomentOver(moment, sample, now),
    }).toEqual({
      held: true,
      over: true,
    });
  });
});
