import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SettingsService } from "../settings/settings.service";
import { provideSnakeHistory } from "./history";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideSnakeHistory()],
  });
});

describe("provideSnakeHistory", () => {
  it("forgets the stats, and keeps the settings", () => {
    const stats = TestBed.inject(StatsService);
    const settings = TestBed.inject(SettingsService);
    stats.recordEnd("slow", 4, 7);
    settings.update({ sound: false });

    TestBed.inject(GAME_HISTORY).clear();

    expect([stats.stats().slow.best, settings.settings().sound]).toEqual([
      0,
      false,
    ]);
  });
});
