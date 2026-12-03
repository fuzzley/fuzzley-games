import { TestBed } from "@angular/core/testing";
import { itemAt } from "@fz/core/records";
import { GAME_HISTORY } from "@fz/game-ui/history";
import { provideMemoryStorage } from "@fz/ui/testing";
import { SMALL_LEVELS } from "../../testing/small_levels";
import { GAME_LEVELS } from "../tokens";
import { provideFuzzFluxHistory } from "./history";
import { ProgressService } from "./progress.service";
import { RecordsService } from "./records.service";

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(),
      { provide: GAME_LEVELS, useValue: SMALL_LEVELS },
      provideFuzzFluxHistory(),
    ],
  });
});

describe("provideFuzzFluxHistory", () => {
  it("forgets the levels cleared and each level's record", () => {
    const level = itemAt(SMALL_LEVELS, 0).data;
    const progress = TestBed.inject(ProgressService);
    const records = TestBed.inject(RecordsService);
    progress.recordCleared("1");
    records.cleared(level, 2, 3);

    TestBed.inject(GAME_HISTORY).clear();

    expect([progress.isOpen(2), records.levels()]).toEqual([false, {}]);
  });
});
