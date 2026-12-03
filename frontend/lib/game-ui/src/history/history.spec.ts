import { Injectable } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { GAME_HISTORY, type HistoryStore, provideGameHistory } from "./history";

/** What the stores below have emptied, in the order they did. */
let emptied: string[];

/** A game's stats, as far as Clear history needs them. */
@Injectable({ providedIn: "root" })
class Stats implements HistoryStore {
  clear(): void {
    emptied.push("stats");
  }
}

/** A game's progress, as far as Clear history needs it. */
@Injectable({ providedIn: "root" })
class Progress implements HistoryStore {
  clear(): void {
    emptied.push("progress");
  }
}

beforeEach(() => {
  emptied = [];
});

describe("provideGameHistory", () => {
  it("says what the player loses", () => {
    TestBed.configureTestingModule({
      providers: [provideGameHistory("You'll lose your stats.", Stats)],
    });

    expect(TestBed.inject(GAME_HISTORY).lost).toBe("You'll lose your stats.");
  });

  it("empties each store, in the order given", () => {
    TestBed.configureTestingModule({
      providers: [provideGameHistory("You'll lose it all.", Progress, Stats)],
    });

    TestBed.inject(GAME_HISTORY).clear();

    expect(emptied).toEqual(["progress", "stats"]);
  });
});
