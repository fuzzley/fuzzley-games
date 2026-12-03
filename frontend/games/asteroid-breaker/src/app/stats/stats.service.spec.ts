import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { RULES_VERSION, type RunRecords } from "../../rules/run/stats";
import { provideSpecWaves } from "../../testing/play";
import { runRecords } from "../../testing/records";
import { STATS_KEY, StatsService } from "./stats.service";

/**
 * Returns what a run's end brings to the records, at a score and a wave,
 * started at the specs' sector.
 */
function ended(score: number, wave: number): RunRecords["ended"] {
  return { score, wave, sector: "specs" };
}

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage), ...provideSpecWaves()],
  });
});

/** Returns what is stored, as a player's browser holds it. */
function stored(): unknown {
  return JSON.parse(storage.getItem(STATS_KEY) ?? "null");
}

/** Stores records as a player's browser would hold them, at the version the service writes. */
function store(stats: object): void {
  storage.setItem(STATS_KEY, JSON.stringify({ version: 1, ...stats }));
}

describe("StatsService", () => {
  it("starts a new player with no runs", () => {
    const stats = TestBed.inject(StatsService);

    expect(stats.stats().speeds.normal).toEqual({
      runs: 0,
      best: 0,
      bestRules: RULES_VERSION,
      furthest: 0,
      strays: 0,
      clearedAll: false,
    });
  });

  it("forgets every record as they are cleared, here and in storage", () => {
    const stats = TestBed.inject(StatsService);
    stats.record(runRecords({ ended: ended(900, 4) }));

    stats.clear();

    expect([stats.stats().speeds.normal.best, stored()]).toEqual([0, null]);
  });

  it("calls a score above the best a new best, and keeps it", () => {
    const stats = TestBed.inject(StatsService);
    stats.record(runRecords({ started: true }));

    const newBest = stats.record(runRecords({ ended: ended(900, 2) }));

    expect({ newBest, normal: stats.stats().speeds.normal }).toEqual({
      newBest: true,
      normal: {
        runs: 1,
        best: 900,
        bestRules: RULES_VERSION,
        furthest: 2,
        strays: 0,
        clearedAll: false,
      },
    });
  });

  it("calls a score a new best against a best stored before the rules were numbered, however much lower", () => {
    store({
      speeds: { normal: { runs: 1, best: 9000, furthest: 3, strays: 0 } },
    });
    const stats = TestBed.inject(StatsService);

    const newBest = stats.record(runRecords({ ended: ended(40, 1) }));

    expect([newBest, stats.stats().speeds.normal.best]).toEqual([true, 40]);
  });

  it("calls a score no more than the best no new best", () => {
    const stats = TestBed.inject(StatsService);
    stats.record(runRecords({ ended: ended(900, 2) }));

    expect(stats.record(runRecords({ ended: ended(900, 1) }))).toBe(false);
  });

  it("calls a change that ends no run no new best", () => {
    const stats = TestBed.inject(StatsService);

    expect(stats.record(runRecords({ started: true }))).toBe(false);
  });

  it("counts the strays brought home", () => {
    const stats = TestBed.inject(StatsService);

    stats.record(runRecords({ strays: 2 }));

    expect(stats.stats().speeds.normal.strays).toBe(2);
  });

  it("keeps the records for the next visit", () => {
    TestBed.inject(StatsService).record(
      runRecords({ speed: "fast", started: true }),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage), ...provideSpecWaves()],
    });

    expect(TestBed.inject(StatsService).stats().speeds.fast.runs).toBe(1);
  });

  it("stores nothing for a change that changes nothing", () => {
    const stats = TestBed.inject(StatsService);

    stats.record(runRecords({}));

    expect(stored()).toBeNull();
  });

  it("takes up the best of a run started in Endless", () => {
    store({ sectors: { endless: { normal: 1200 } } });

    const stats = TestBed.inject(StatsService);

    expect(stats.stats().sectors).toEqual({ endless: { normal: 1200 } });
  });

  it("takes up the records stored, dropping a sector the game no longer has", () => {
    store({
      speeds: { normal: { runs: 2, best: 900, furthest: 3, strays: 1 } },
      sectors: { specs: { normal: 900 }, gone: { normal: 40 } },
    });

    const stats = TestBed.inject(StatsService);

    expect({
      normal: stats.stats().speeds.normal,
      sectors: stats.stats().sectors,
    }).toEqual({
      normal: {
        runs: 2,
        best: 900,
        bestRules: 1,
        furthest: 3,
        strays: 1,
        clearedAll: false,
      },
      sectors: { specs: { normal: 900 } },
    });
  });
});
