import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SECTOR_WAVES, provideSpecWaves } from "../../testing/play";
import { runRecords } from "../../testing/records";
import { provideAsteroidBreakerHistory } from "./history";
import { ProgressService } from "./progress.service";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(),
      ...provideSpecWaves(SECTOR_WAVES),
      provideAsteroidBreakerHistory(),
    ],
  });
});

describe("provideAsteroidBreakerHistory", () => {
  it("forgets the sectors reached and the records", () => {
    const progress = TestBed.inject(ProgressService);
    const stats = TestBed.inject(StatsService);
    progress.record({ reached: ["far"] });
    stats.record(
      runRecords({ ended: { score: 900, wave: 4, sector: "near" } }),
    );

    TestBed.inject(GAME_HISTORY).clear();

    expect([progress.isOpen("far"), stats.stats().speeds.normal.best]).toEqual([
      false,
      0,
    ]);
  });
});
