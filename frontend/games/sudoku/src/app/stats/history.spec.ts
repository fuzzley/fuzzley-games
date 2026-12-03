import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SettingsService } from "../settings/settings.service";
import { provideSudokuHistory } from "./history";
import { StatsService } from "./stats.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideSudokuHistory()],
  });
});

describe("provideSudokuHistory", () => {
  it("forgets the stats, and keeps the settings", () => {
    const stats = TestBed.inject(StatsService);
    const settings = TestBed.inject(SettingsService);
    stats.recordSolve("easy", 95, 0);
    settings.update({ level: "hard" });

    TestBed.inject(GAME_HISTORY).clear();

    expect([stats.stats().easy.solved, settings.settings().level]).toEqual([
      0,
      "hard",
    ]);
  });
});
