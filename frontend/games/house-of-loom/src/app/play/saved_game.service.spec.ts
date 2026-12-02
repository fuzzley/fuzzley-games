import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { gameBegun } from "../../rules/game/act";
import type { Game, Progress } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { GameService } from "./game.service";
import { SavedGameService } from "./saved_game.service";

/** Where the game in play is kept, in its own words, so a rename fails. */
const SAVED_GAME_KEY = "house-of-loom-game";

/** Where the progress is kept, in its own words, so a rename fails. */
const PROGRESS_KEY = "house-of-loom-progress";

/** The progress of a game that has given the first request, open from the start, 2 stars. */
const TWO_STARS: Progress = {
  stars: { "request:first-customer": 2 },
  woven: undefined,
};

/** A game played a while: the player in the parlor, dressed in a crown, the first request in play. */
const PLAYED: Game = {
  ...gameBegun(NEW_HOUSE),
  place: { kind: "room", room: "parlor", part: "rug" },
  look: lookOf({ hat: "crown" }),
  visit: {
    visit: "request:first-customer",
    arrived: lookOf({ hat: "topHat" }),
  },
  progress: TWO_STARS,
};

/** Returns a store holding entries, as a visit before kept them, by key. */
function keeping(entries: Readonly<Record<string, unknown>>): MemoryStorage {
  const storage = new MemoryStorage();
  for (const [key, value] of Object.entries(entries)) {
    storage.setItem(key, JSON.stringify(value));
  }
  return storage;
}

/** Returns what a store holds under a key, or null for nothing. */
function kept(storage: MemoryStorage, key: string): unknown {
  return JSON.parse(storage.getItem(key) ?? "null");
}

/** Returns the game as the page opens, its saved game taken up from a store. */
function openPage(storage: MemoryStorage): GameService {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
  TestBed.inject(SavedGameService);
  return TestBed.inject(GameService);
}

describe("SavedGameService", () => {
  it("begins a game afresh where nothing was kept", () => {
    const game = openPage(new MemoryStorage());

    expect(game.game()).toStrictEqual(gameBegun(NEW_HOUSE));
  });

  it("takes up the game kept as the page loads, with its progress", () => {
    const storage = keeping({
      [SAVED_GAME_KEY]: {
        version: 1,
        place: PLAYED.place,
        look: PLAYED.look,
        house: PLAYED.house,
        visit: PLAYED.visit,
      },
      [PROGRESS_KEY]: { version: 1, stars: TWO_STARS.stars },
    });

    const game = openPage(storage);

    expect(game.game()).toStrictEqual(PLAYED);
  });

  it("keeps the stars where the game's own entry was lost", () => {
    const storage = keeping({
      [PROGRESS_KEY]: { version: 1, stars: TWO_STARS.stars },
    });

    const game = openPage(storage);

    expect(game.game()).toStrictEqual({
      ...gameBegun(NEW_HOUSE),
      progress: TWO_STARS,
    });
  });

  it("keeps the game as a tap changes it, without Undo's steps", () => {
    const storage = new MemoryStorage();
    const game = openPage(storage);

    game.play({ kind: "thing", id: "crown" });
    TestBed.tick();

    expect(kept(storage, SAVED_GAME_KEY)).toEqual({
      version: 1,
      place: { kind: "dressingRoom", part: "hat" },
      look: lookOf({ hat: "crown" }),
      house: NEW_HOUSE,
    });
  });

  it("keeps the progress apart as it changes", () => {
    const storage = new MemoryStorage();
    const game = openPage(storage);

    game.takeUp(PLAYED);
    TestBed.tick();

    expect(kept(storage, PROGRESS_KEY)).toEqual({
      version: 1,
      stars: TWO_STARS.stars,
    });
  });
});
