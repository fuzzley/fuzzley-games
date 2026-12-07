import { LEAST_DEPTH, MOST_DEPTH } from "../rules/field";
import { WallDebugService } from "./debug_service";

interface MadeUpTuned {
  readonly pace: number;
  readonly rule: number;
}

const DEFAULTS: MadeUpTuned = { pace: 10, rule: 5 };

class MadeUpDebugService extends WallDebugService<MadeUpTuned> {
  constructor() {
    super(DEFAULTS, (tuned) => tuned.rule !== DEFAULTS.rule);
  }
}

describe("WallDebugService", () => {
  it("starts at defaults with room depth, locked levels, fresh certificates and on-record run", () => {
    const debug = new MadeUpDebugService();

    expect({
      tuning: debug.tuning.tuning(),
      depth: debug.depth(),
      everyLevelOpen: debug.everyLevelOpen(),
      certificatesStale: debug.certificatesStale(),
      runOffRecord: debug.runOffRecord(),
    }).toEqual({
      tuning: DEFAULTS,
      depth: null,
      everyLevelOpen: false,
      certificatesStale: false,
      runOffRecord: false,
    });
  });

  it("latches runOffRecord on any retune and keeps it latched after reset until the next run", () => {
    const debug = new MadeUpDebugService();

    debug.tuning.tune("pace", 15);
    const afterTune = debug.runOffRecord();
    debug.tuning.reset();
    const afterReset = debug.runOffRecord();
    debug.startRun();

    expect([afterTune, afterReset, debug.runOffRecord()]).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("keeps an untouched run on record on no-op tunes and resets", () => {
    const debug = new MadeUpDebugService();

    debug.tuning.tune("pace", DEFAULTS.pace);
    const afterSame = debug.runOffRecord();
    debug.tuning.reset();

    expect([afterSame, debug.runOffRecord()]).toEqual([false, false]);
  });

  it("marks certificates stale only when the stale predicate holds", () => {
    const debug = new MadeUpDebugService();

    debug.tuning.tune("pace", 20);
    const paceOnly = debug.certificatesStale();
    debug.tuning.tune("rule", 8);
    const ruleMoved = debug.certificatesStale();
    debug.tuning.reset();

    expect([paceOnly, ruleMoved, debug.certificatesStale()]).toEqual([
      false,
      true,
      false,
    ]);
  });

  it.each([[{ kept: true }], [{ locked: true }], [{ certified: true }]])(
    "marks a new run off record for %j",
    (opened) => {
      const debug = new MadeUpDebugService();

      debug.startRun(opened);

      expect(debug.runOffRecord()).toBe(true);
    },
  );

  it("keeps a new run off record when numbers are already retuned", () => {
    const debug = new MadeUpDebugService();
    debug.tuning.tune("pace", 12);

    debug.startRun();

    expect(debug.runOffRecord()).toBe(true);
  });

  it("sets valid depths and restores room depth with null without costing records", () => {
    const debug = new MadeUpDebugService();

    debug.setDepth(LEAST_DEPTH);
    const least = debug.depth();
    debug.setDepth(MOST_DEPTH);
    const most = debug.depth();
    debug.setDepth(null);

    expect([least, most, debug.depth(), debug.runOffRecord()]).toEqual([
      LEAST_DEPTH,
      MOST_DEPTH,
      null,
      false,
    ]);
  });

  it.each([LEAST_DEPTH - 1, MOST_DEPTH + 1, 14.5])(
    "throws a RangeError for out-of-range depth %s",
    (bad) => {
      const debug = new MadeUpDebugService();

      expect(() => {
        debug.setDepth(bad);
      }).toThrow(RangeError);
    },
  );

  it("toggles everyLevelOpen without affecting runOffRecord", () => {
    const debug = new MadeUpDebugService();

    debug.openEveryLevel(true);
    const opened = debug.everyLevelOpen();
    debug.openEveryLevel(false);

    expect([opened, debug.everyLevelOpen(), debug.runOffRecord()]).toEqual([
      true,
      false,
      false,
    ]);
  });
});
