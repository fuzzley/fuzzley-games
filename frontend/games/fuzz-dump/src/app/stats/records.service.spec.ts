import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { RECORDS } from "./records";
import { RecordsService } from "./records.service";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

/** Stores records as a player's browser would hold them. */
function store(value: unknown): void {
  storage.setItem(RECORDS.key, JSON.stringify(value));
}

/** Returns the records as stored, or null. */
function stored(): unknown {
  return JSON.parse(storage.getItem(RECORDS.key) ?? "null");
}

describe("RecordsService", () => {
  describe("reading", () => {
    it("starts with no best and no game played", () => {
      expect(TestBed.inject(RecordsService).records()).toEqual({
        best: 0,
        relaxedBest: 0,
        played: 0,
      });
    });

    it("reads the records kept", () => {
      store({ version: 1, best: 14_150, relaxedBest: 900, played: 12 });

      expect(TestBed.inject(RecordsService).records()).toEqual({
        best: 14_150,
        relaxedBest: 900,
        played: 12,
      });
    });

    it("reads a record that is no count as none, keeping the rest", () => {
      store({ version: 1, best: -3, relaxedBest: "900", played: 12 });

      expect(TestBed.inject(RecordsService).records()).toEqual({
        best: 0,
        relaxedBest: 0,
        played: 12,
      });
    });

    it("reads records of another version as none", () => {
      store({ version: 2, best: 14_150, relaxedBest: 900, played: 12 });

      expect(TestBed.inject(RecordsService).records()).toEqual({
        best: 0,
        relaxedBest: 0,
        played: 0,
      });
    });
  });

  describe("a game's end", () => {
    beforeEach(() => {
      store({ version: 1, best: 1000, relaxedBest: 500, played: 3 });
    });

    it("keeps a score past the best as the best, and keeps it", () => {
      const records = TestBed.inject(RecordsService);

      const newBest = records.recordEnd(1200, false);

      expect({ newBest, stored: stored() }).toEqual({
        newBest: true,
        stored: { version: 1, best: 1200, relaxedBest: 500, played: 4 },
      });
    });

    it("keeps the best above a lower score, counting the game played", () => {
      const records = TestBed.inject(RecordsService);

      const newBest = records.recordEnd(800, false);

      expect({ newBest, records: records.records() }).toEqual({
        newBest: false,
        records: { best: 1000, relaxedBest: 500, played: 4 },
      });
    });

    it("sets no new best with a score that only equals it", () => {
      expect(TestBed.inject(RecordsService).recordEnd(1000, false)).toBe(false);
    });

    it("keeps a relaxed game's score toward the relaxed best alone", () => {
      const records = TestBed.inject(RecordsService);

      const newBest = records.recordEnd(1200, true);

      expect({ newBest, records: records.records() }).toEqual({
        newBest: true,
        records: { best: 1000, relaxedBest: 1200, played: 4 },
      });
    });

    it("tells a relaxed game's score from the relaxed best, not the best", () => {
      expect(TestBed.inject(RecordsService).recordEnd(800, true)).toBe(true);
    });
  });

  describe("Clear history", () => {
    it("forgets the bests and the games played, here and in storage", () => {
      store({ version: 1, best: 1000, relaxedBest: 500, played: 3 });
      const records = TestBed.inject(RecordsService);

      records.clear();

      expect({ records: records.records(), stored: stored() }).toEqual({
        records: { best: 0, relaxedBest: 0, played: 0 },
        stored: null,
      });
    });
  });
});
