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

const NONE = { best: 0, played: 0 };

describe("RecordsService", () => {
  it("starts a new player with none at any speed", () => {
    expect(TestBed.inject(RecordsService).records()).toEqual({
      normal: NONE,
      slow: NONE,
    });
  });

  it("keeps a game's score as the best at its speed alone, and counts it", () => {
    const records = TestBed.inject(RecordsService);

    records.recordEnd("slow", 1240);

    expect(records.records()).toEqual({
      normal: NONE,
      slow: { best: 1240, played: 1 },
    });
  });

  it.each([
    ["more than", 1241, true, 1241],
    ["as many as", 1240, false, 1240],
    ["fewer than", 1239, false, 1240],
  ])(
    "says whether a game beat the best: %s it, %i",
    (_, score, beaten, best) => {
      const records = TestBed.inject(RecordsService);
      records.recordEnd("normal", 1240);

      const newBest = records.recordEnd("normal", score);

      expect({ newBest, normal: records.records().normal }).toEqual({
        newBest: beaten,
        normal: { best, played: 2 },
      });
    },
  );

  it("calls a first game that scored nothing no best", () => {
    expect(TestBed.inject(RecordsService).recordEnd("normal", 0)).toBe(false);
  });

  it("keeps them for the next visit", () => {
    TestBed.inject(RecordsService).recordEnd("slow", 1240);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage)],
    });

    expect(TestBed.inject(RecordsService).records().slow).toEqual({
      best: 1240,
      played: 1,
    });
  });

  it("reads what makes no sense as none, and keeps the rest", () => {
    storage.setItem(
      RECORDS.key,
      JSON.stringify({
        version: RECORDS.version,
        normal: { best: "lots", played: 3 },
        slow: 7,
      }),
    );

    expect(TestBed.inject(RecordsService).records()).toEqual({
      normal: { best: 0, played: 3 },
      slow: NONE,
    });
  });

  it("forgets every speed's as they are cleared, here and in storage", () => {
    const records = TestBed.inject(RecordsService);
    records.recordEnd("normal", 1240);

    records.clear();

    expect([records.records().normal, storage.getItem(RECORDS.key)]).toEqual([
      NONE,
      null,
    ]);
  });
});
