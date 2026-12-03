import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { provideHistory } from "./history";
import { ProgressService } from "./progress.service";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideHistory()],
  });
});

describe("provideHistory", () => {
  it("forgets the levels cleared and the records", () => {
    const progress = TestBed.inject(ProgressService);
    const stats = TestBed.inject(StatsService);
    progress.recordCleared("first-bounce");
    stats.recordStart();
    stats.recordEnd({ score: 4400, level: 2 });

    TestBed.inject(GAME_HISTORY).clear();

    expect([progress.isOpen(2), stats.stats().best]).toEqual([false, 0]);
  });
});
