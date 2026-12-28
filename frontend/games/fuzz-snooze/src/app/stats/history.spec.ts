import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SettingsService } from "../settings/settings.service";
import { provideFuzzSnoozeHistory } from "./history";
import { RecordsService } from "./records.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideFuzzSnoozeHistory()],
  });
});

describe("provideFuzzSnoozeHistory", () => {
  it("forgets the best at every speed, and keeps the settings", () => {
    const records = TestBed.inject(RecordsService);
    const settings = TestBed.inject(SettingsService);
    records.recordEnd("normal", 1240);
    records.recordEnd("slow", 800);
    settings.update({ sound: false });

    TestBed.inject(GAME_HISTORY).clear();

    const { normal, slow } = records.records();
    expect({
      bests: [normal.best, slow.best],
      sound: settings.settings().sound,
    }).toEqual({ bests: [0, 0], sound: false });
  });
});
