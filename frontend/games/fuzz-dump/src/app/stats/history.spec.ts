import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideFuzzDumpHistory } from "./history";
import { RecordsService } from "./records.service";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideFuzzDumpHistory()] });
});

describe("provideFuzzDumpHistory", () => {
  it("forgets the best, the relaxed best and the games played", () => {
    const records = TestBed.inject(RecordsService);
    records.recordEnd(12_400, false);
    records.recordEnd(3_000, true);

    TestBed.inject(GAME_HISTORY).clear();

    expect(records.records()).toEqual({ best: 0, relaxedBest: 0, played: 0 });
  });
});
