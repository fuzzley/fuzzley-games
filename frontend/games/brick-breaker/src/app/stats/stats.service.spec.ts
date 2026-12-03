import { TestBed } from "@angular/core/testing";
import { levelsOf } from "@fz/core/levels";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import type { LevelSetData } from "../../rules/levels/levels";
import type { EndedRun } from "../../rules/run/stats";
import type { Speed } from "../../rules/speed";
import { provideSpecLevels } from "../../testing/play";
import { GAME_LEVELS } from "../tokens";
import { STATS_KEY, StatsService } from "./stats.service";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage), ...provideSpecLevels()],
  });
});

/** Stores stats as a player's browser would hold them. */
function store(value: unknown): void {
  storage.setItem(STATS_KEY, JSON.stringify(value));
}

/** Returns a run ended at a speed, a score and a level. */
function endedRun(speed: Speed, score: number, level: number): EndedRun {
  return { speed, score, level };
}

/** Returns what is stored, as a player's browser holds it. */
function stored(): unknown {
  return JSON.parse(storage.getItem(STATS_KEY) ?? "null");
}

const NONE = { runs: 0, best: 0, furthest: 0 };

describe("StatsService", () => {
  it("starts a new player with no runs and no bests", () => {
    const stats = TestBed.inject(StatsService);

    expect(stats.stats()).toEqual({
      speeds: { relaxed: NONE, normal: NONE, fast: NONE, custom: NONE },
      levels: {},
      layouts: {},
    });
  });

  it("counts a run started at its speed", () => {
    const stats = TestBed.inject(StatsService);

    stats.recordStart("fast");

    expect(stats.stats().speeds.fast.runs).toBe(1);
  });

  it("keeps an ended run's score and level as the best and the furthest", () => {
    const stats = TestBed.inject(StatsService);
    stats.recordStart("normal");

    stats.recordEnd(endedRun("normal", 4400, 2));

    expect(stats.stats().speeds.normal).toEqual({
      runs: 1,
      best: 4400,
      furthest: 2,
    });
  });

  it("calls a score above the best a new best", () => {
    const stats = TestBed.inject(StatsService);
    stats.recordEnd(endedRun("normal", 500, 1));

    expect(stats.recordEnd(endedRun("normal", 600, 1))).toBe(true);
  });

  it("keeps a level's best points at each speed", () => {
    const stats = TestBed.inject(StatsService);

    stats.recordLevel("blasts", "normal", 4100);
    stats.recordLevel("blasts", "fast", 3000);
    stats.recordLevel("blasts", "normal", 2500);

    expect(stats.stats().levels).toEqual({
      blasts: { normal: 4100, fast: 3000 },
    });
  });

  it("stores nothing for a cleared level's points short of its best", () => {
    const stats = TestBed.inject(StatsService);
    stats.recordLevel("blasts", "normal", 4100);
    const elsewhere = { version: 1, speeds: {}, levels: {} };
    store(elsewhere);

    stats.recordLevel("blasts", "normal", 2500);

    expect(stored()).toEqual(elsewhere);
  });

  it("forgets every speed's stats and level's points as they are cleared, here and in storage", () => {
    const stats = TestBed.inject(StatsService);
    stats.recordEnd(endedRun("normal", 4400, 3));
    stats.recordLevel("wide", "relaxed", 1200);

    stats.clear();

    expect([stats.stats(), stored()]).toEqual([
      {
        speeds: { relaxed: NONE, normal: NONE, fast: NONE, custom: NONE },
        levels: {},
        layouts: {},
      },
      null,
    ]);
  });

  it("keeps the stats for the next visit", () => {
    TestBed.inject(StatsService).recordLevel("wide", "relaxed", 1200);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage), ...provideSpecLevels()],
    });

    expect(TestBed.inject(StatsService).stats().levels).toEqual({
      wide: { relaxed: 1200 },
    });
  });

  it("reads the stats stored, for the levels the game has", () => {
    store({
      version: 1,
      speeds: { relaxed: { runs: 2, best: 900, furthest: 3 } },
      levels: { blasts: { normal: 4100 }, gone: { normal: 100 } },
    });

    const stats = TestBed.inject(StatsService);

    expect(stats.stats()).toEqual({
      speeds: {
        relaxed: { runs: 2, best: 900, furthest: 3 },
        normal: NONE,
        fast: NONE,
        custom: NONE,
      },
      levels: { blasts: { normal: 4100 } },
      layouts: { blasts: 1 },
    });
  });

  it("stores the layout a level's points were made on", () => {
    const redrawn = levelsOf<LevelSetData>([
      {
        id: "set",
        name: "Set",
        place: "playroom",
        drops: 0,
        levels: [
          { id: "redrawn", name: "Redrawn", layout: 2, mark: 5, bricks: ["o"] },
        ],
      },
    ]);
    TestBed.overrideProvider(GAME_LEVELS, { useValue: redrawn });

    TestBed.inject(StatsService).recordLevel("redrawn", "normal", 2500);

    expect(stored()).toMatchObject({
      levels: { redrawn: { normal: 2500 } },
      layouts: { redrawn: 2 },
    });
  });

  it("keeps nothing for a level the game doesn't have", () => {
    const stats = TestBed.inject(StatsService);

    stats.recordLevel("gone", "normal", 4100);

    expect(stats.stats().levels).toEqual({});
  });
});
