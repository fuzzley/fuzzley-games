import { EVENT_LOG_SIZE, type FieldEvent, FieldEventLog } from "./events";

/** Returns the latest event of a log, but for its serial. */
function latestOf(log: FieldEventLog): Partial<FieldEvent> {
  const events: Partial<FieldEvent>[] = [];
  log.forEachSince(log.latest - 1, (event) => {
    const { serial: _, ...rest } = event;
    events.push(rest);
  });
  return events[0] ?? {};
}

/** An event of nothing, which each spec's event is told apart from. */
const NOTHING = {
  x: 0,
  y: 0,
  sleeper: null,
  count: 0,
  by: null,
  fromX: 0,
  fromY: 0,
};

/** A place on the sky. */
const HERE = { x: 3, y: 8 };

describe("FieldEventLog", () => {
  it.each<{
    readonly says: string;
    readonly add: (log: FieldEventLog) => void;
    readonly event: Partial<FieldEvent>;
  }>([
    {
      says: "a wave, by its number, at no place",
      add: (log) => {
        log.add("wave", 4);
      },
      event: { kind: "wave", count: 4 },
    },
    {
      says: "your static full, at your place",
      add: (log) => {
        log.addYou("ready", HERE);
      },
      event: { kind: "ready", ...HERE },
    },
    {
      says: "you turned drowsy, and by what",
      add: (log) => {
        log.addDrowsy(HERE, "tumbler");
      },
      event: { kind: "drowsy", ...HERE, by: "tumbler" },
    },
    {
      says: "a jolt, and how many it will wake",
      add: (log) => {
        log.addJolt(HERE, 5);
      },
      event: { kind: "jolt", ...HERE, count: 5 },
    },
    {
      says: "static on its way to a sleeper, and from where",
      add: (log) => {
        log.addArc(HERE, "deep", { x: 2, y: 7 });
      },
      event: { kind: "arc", ...HERE, sleeper: "deep", fromX: 2, fromY: 7 },
    },
    {
      says: "a yawn popped",
      add: (log) => {
        log.addPop(HERE);
      },
      event: { kind: "pop", ...HERE },
    },
    {
      says: "a sleeper woken, its points and by what",
      add: (log) => {
        log.addWake(HERE, "light", 40, "static");
      },
      event: {
        kind: "wake",
        ...HERE,
        sleeper: "light",
        count: 40,
        by: "static",
      },
    },
    {
      says: "what else happened to a sleeper",
      add: (log) => {
        log.addSleeper("rock", HERE, "tumbler");
      },
      event: { kind: "rock", ...HERE, sleeper: "tumbler" },
    },
  ])("records $says", ({ add, event }) => {
    const log = new FieldEventLog();

    add(log);

    expect(latestOf(log)).toEqual({ ...NOTHING, ...event });
  });

  it("leaves nothing of an older event in the record a new one takes", () => {
    const log = new FieldEventLog();
    log.addArc(HERE, "deep", { x: 2, y: 7 });
    for (let more = 1; more < EVENT_LOG_SIZE; more++) {
      log.addWake(HERE, "light", 40, "static");
    }

    log.add("low", 0);

    expect(latestOf(log)).toEqual({ ...NOTHING, kind: "low" });
  });
});
