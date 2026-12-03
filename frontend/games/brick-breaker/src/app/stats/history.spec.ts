import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { STAR } from "../../rules/run/stars";
import { provideSpecLevels } from "../../testing/play";
import { provideBrickBreakerHistory } from "./history";
import { ProgressService } from "./progress.service";
import { StarsService } from "./stars.service";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(),
      ...provideSpecLevels(),
      provideBrickBreakerHistory(),
    ],
  });
});

describe("provideBrickBreakerHistory", () => {
  it("forgets the levels cleared, every star, the first among them, and the stats", () => {
    const progress = TestBed.inject(ProgressService);
    const stars = TestBed.inject(StarsService);
    const stats = TestBed.inject(StatsService);
    progress.recordCleared("blasts");
    stars.recordWon("blasts", STAR.clear | STAR.clean);
    stats.recordEnd({ speed: "normal", score: 4400, level: 3 });

    TestBed.inject(GAME_HISTORY).clear();

    expect([
      progress.isOpen(2),
      stars.heldBy("blasts"),
      stats.stats().speeds.normal.best,
    ]).toEqual([false, [], 0]);
  });
});
