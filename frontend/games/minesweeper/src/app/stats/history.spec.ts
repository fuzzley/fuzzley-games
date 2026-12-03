import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SettingsService } from "../settings/settings.service";
import { provideMinesweeperHistory } from "./history";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideMinesweeperHistory()],
  });
});

describe("provideMinesweeperHistory", () => {
  it("forgets the stats, and keeps the settings", () => {
    const stats = TestBed.inject(StatsService);
    const settings = TestBed.inject(SettingsService);
    stats.recordWin("easy", 95);
    settings.update({ difficulty: "hard" });

    TestBed.inject(GAME_HISTORY).clear();

    expect([stats.stats().easy.won, settings.settings().difficulty]).toEqual([
      0,
      "hard",
    ]);
  });
});
