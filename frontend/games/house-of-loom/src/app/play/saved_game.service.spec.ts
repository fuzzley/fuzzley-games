import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { gameBegun } from "../../rules/game/act";
import { visiting } from "../../rules/game/act_visits";
import type { Game, Progress } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookWords } from "../../rules/look/look_words";
import { ownedRoomThings, ownedTiles } from "../../rules/visits/gifts";
import { NO_PROGRESS } from "../../rules/visits/progress";
import G1 from "../../testing/kept/G1.json";
import G2 from "../../testing/kept/G2.json";
import G3 from "../../testing/kept/G3.json";
import { lookOf } from "../../testing/looks";
import { GameService } from "./game.service";
import { SavedGameService } from "./saved_game.service";

/** Where the game in play is kept, in its own words, so a rename fails. */
const SAVED_GAME_KEY = "house-of-loom-game";

/** Where the progress is kept, in its own words, so a rename fails. */
const PROGRESS_KEY = "house-of-loom-progress";

/** Where the album is kept, in its own words, so a rename fails. */
const ALBUM_KEY = "house-of-loom-album";

/** Two looks kept, oldest first: a beanie, then a gold fuzzball in a crown in the parlor. */
const TWO_LOOKS = [
  lookOf({ hat: "beanie" }),
  lookOf({ dye: "gold", hat: "crown", backdrop: "room:parlor" }),
];

/** The progress of a game that has given the first request, open from the start, 2 stars. */
const TWO_STARS: Progress = {
  stars: { "request:first-customer": 2 },
  woven: undefined,
};

/** A game played a while: its welcome answered, the player in the parlor, dressed in a crown, the first request in play. */
const PLAYED: Game = {
  ...gameBegun(NEW_HOUSE),
  welcomed: true,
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

/** Returns a store holding each entry exactly as a live build's `localStorage` held it. */
function keptBy(entries: Readonly<Record<string, string>>): MemoryStorage {
  const storage = new MemoryStorage();
  for (const [key, value] of Object.entries(entries)) {
    storage.setItem(key, value);
  }
  return storage;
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

  it("keeps the game as a tap changes it, without Undo's steps, its welcome still waiting", () => {
    const storage = new MemoryStorage();
    const game = openPage(storage);

    game.play({ kind: "thing", id: "crown" });
    TestBed.tick();

    expect(kept(storage, SAVED_GAME_KEY)).toEqual({
      version: 1,
      place: { kind: "dressingRoom", part: "hat" },
      look: lookOf({ hat: "crown" }),
      house: NEW_HOUSE,
      welcomed: false,
    });
  });

  it("keeps the house as a tap in a room changes it", () => {
    const storage = new MemoryStorage();
    const game = openPage(storage);
    game.takeUp({
      ...game.game(),
      place: { kind: "room", room: "parlor", part: "rug" },
    });

    game.play({ kind: "roomThing", id: "runner" });
    TestBed.tick();

    expect(kept(storage, SAVED_GAME_KEY)).toMatchObject({
      house: { parlor: { ...NEW_HOUSE.parlor, rug: { id: "runner" } } },
    });
  });

  it("takes up the looks kept apart, oldest first, beside the game", () => {
    const storage = keeping({
      [SAVED_GAME_KEY]: {
        version: 1,
        place: PLAYED.place,
        look: PLAYED.look,
        house: PLAYED.house,
        visit: PLAYED.visit,
      },
      [PROGRESS_KEY]: { version: 1, stars: TWO_STARS.stars },
      [ALBUM_KEY]: { version: 1, looks: TWO_LOOKS },
    });

    const game = openPage(storage);

    expect(game.game()).toStrictEqual({ ...PLAYED, album: TWO_LOOKS });
  });

  it("keeps the looks where the game's own entry was lost", () => {
    const storage = keeping({
      [ALBUM_KEY]: { version: 1, looks: TWO_LOOKS },
    });

    const game = openPage(storage);

    expect(game.game().album).toStrictEqual(TWO_LOOKS);
  });

  it("drops looks kept under another version", () => {
    const storage = keeping({
      [ALBUM_KEY]: { version: 2, looks: TWO_LOOKS },
    });

    const game = openPage(storage);

    expect(game.game().album).toStrictEqual([]);
  });

  it("keeps the album apart as a look is kept", () => {
    const storage = new MemoryStorage();
    const game = openPage(storage);

    game.play({ kind: "thing", id: "crown" });
    game.play({ kind: "keep" });
    TestBed.tick();

    expect(kept(storage, ALBUM_KEY)).toEqual({
      version: 1,
      looks: [lookOf({ hat: "crown" })],
    });
  });

  it("keeps nothing of the album until it changes", () => {
    const storage = new MemoryStorage();
    openPage(storage);

    TestBed.tick();

    expect(storage.getItem(ALBUM_KEY)).toBeNull();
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

  describe("the game G1's live build kept", () => {
    it("is taken up whole: the place, the look and the house", () => {
      const stored: unknown = JSON.parse(G1.storage[SAVED_GAME_KEY]);

      const game = openPage(keptBy(G1.storage));

      const { place, look, house, visit } = game.game();
      expect({ version: 1, place, look, house }).toEqual(stored);
      expect(visit).toBeUndefined();
    });

    it("shows the fuzzball as the live build did once taken up", () => {
      const game = openPage(keptBy(G1.storage));

      expect(lookWords(game.game().look)).toBe(G1.lookAfterReload);
    });
  });

  describe("the game G2's live build kept", () => {
    it("is taken up whole, with no progress: the place, the look dressed up in the parlor, and the house, the parlor's lamps lit, its round rug and blue sofa", () => {
      const stored: unknown = JSON.parse(G2.storage[SAVED_GAME_KEY]);

      const game = openPage(keptBy(G2.storage));

      const { place, look, house, visit, progress } = game.game();
      expect({ version: 1, place, look, house }).toEqual(stored);
      expect([visit, progress]).toEqual([undefined, NO_PROGRESS]);
    });

    it("shows the fuzzball as the live build did once taken up", () => {
      const game = openPage(keptBy(G2.storage));

      expect(lookWords(game.game().look)).toBe(G2.lookAfterReload);
    });
  });

  describe("the game G3's live build kept", () => {
    it("is taken up whole, with its progress: the place, the look in the sun hat, the house and Request 2 in play with the look it arrived in", () => {
      const stored: unknown = JSON.parse(G3.storage[SAVED_GAME_KEY]);
      const storedProgress: unknown = JSON.parse(G3.storage[PROGRESS_KEY]);

      const game = openPage(keptBy(G3.storage));

      const { place, look, house, visit, progress } = game.game();
      expect({ version: 1, place, look, house, visit }).toStrictEqual(stored);
      expect({ version: 1, stars: progress.stars }).toStrictEqual(
        storedProgress,
      );
      expect(progress.woven).toBeUndefined();
    });

    it("has Request 2 in play as the live build showed it, A hat granted and its other 2 wishes not", () => {
      const game = openPage(keptBy(G3.storage));

      const playing = visiting(game.game());

      expect({
        name: playing?.entry.data.name,
        granted: playing?.judged.granted,
      }).toEqual({ name: "Beach day", granted: [false, true, false] });
    });

    it("owns the gifts its 3-star visits wove: the Monocle and the Flower rug", () => {
      const { stars } = openPage(keptBy(G3.storage)).game().progress;

      expect([
        ownedTiles(stars).has("monocle"),
        ownedRoomThings(stars).has("flowerRug"),
      ]).toEqual([true, true]);
    });
  });
});
