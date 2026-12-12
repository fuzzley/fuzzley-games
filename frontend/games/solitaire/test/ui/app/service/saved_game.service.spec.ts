// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { SavedGameService } from "@/ui/app/service/saved_game.service";
import { GameCatalogService } from "@/ui/app/service/game_catalog.service";
import type { GamePosition } from "@/ui/app/model/game_position";
import type { GameSnapshot } from "@/engine/tableau/session/game_snapshot";
import {
  createMockGameModel,
  type MockGameModel,
} from "@test/support/ui/game_mock";
import {
  asCatalog,
  createMockCatalog,
  type MockCatalogHarness,
} from "@test/support/ui/catalog_mock";
import { flushMicrotasks } from "@test/support/async";

const STORAGE_KEY = "fsolitaire-saved-game";

/** A snapshot with a score to tell it apart from the mock's own. */
const SNAPSHOT: GameSnapshot = {
  piles: [],
  score: 250,
  history: [],
  deal: [],
};

/** A saved Klondike game played by the mock catalog's rules. */
const SAVED: GamePosition = {
  gameId: "klondike",
  options: { drawCount: 3, almostWin: 0 },
  snapshot: SNAPSHOT,
};

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

// A test that hushes a warning gives the console back after it.
afterEach(() => {
  vi.restoreAllMocks();
});

interface Harness {
  readonly model: MockGameModel;
  readonly catalog: MockCatalogHarness;
}

/**
 * Starts the service over the mock catalog, with `saved` already kept as
 * this build keeps it.
 */
function start(
  saved?: object,
  model: MockGameModel = createMockGameModel(),
): Harness {
  if (saved !== undefined) {
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, version: 1 }));
  }
  return startOver(model);
}

/** Starts the service over the mock catalog, with storage as it is. */
function startOver(model: MockGameModel = createMockGameModel()): Harness {
  const catalog = createMockCatalog(model);
  TestBed.configureTestingModule({
    providers: [
      { provide: GameCatalogService, useValue: asCatalog(catalog.catalog) },
    ],
  });
  TestBed.inject(SavedGameService);
  TestBed.tick();
  return { model, catalog };
}

/** Returns the game in storage, or null when there is none. */
function stored(): GamePosition | null {
  const raw = storage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as GamePosition) : null;
}

/** Lets a change the game published reach storage. */
async function settle(): Promise<void> {
  await flushMicrotasks();
  TestBed.tick();
}

describe("SavedGameService", () => {
  describe("at startup", () => {
    it("restores the saved game when it is the game on the table", () => {
      const { model } = start(SAVED);

      expect(model.restore).toHaveBeenCalledWith(SNAPSHOT);
    });

    it("leaves a saved game of another game alone", () => {
      const { model } = start({ ...SAVED, gameId: "freecell" });

      expect(model.restore).not.toHaveBeenCalled();
    });

    it("leaves a saved game played by other rules alone", () => {
      const { model } = start({ ...SAVED, options: { drawCount: 1 } });

      expect(model.restore).not.toHaveBeenCalled();
    });

    it("ignores a saved game it cannot read", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      const { model } = start({ gameId: "klondike" });

      expect(model.restore).not.toHaveBeenCalled();
    });

    it("carries on with a fresh deal when the saved game does not fit", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const model = createMockGameModel();
      model.restore.mockImplementation(() => {
        throw new Error("This game has no pile.");
      });

      expect(() => start(SAVED, model)).not.toThrow();
    });
  });

  describe("while playing", () => {
    it("saves the game on the table once it changes", async () => {
      const { model } = start();

      model.state.update({ moves: 1 });
      await settle();

      expect(stored()).toEqual({
        gameId: "klondike",
        options: { drawCount: 3, almostWin: 0 },
        snapshot: model.snapshot(),
        version: 1,
      });
    });

    it("saves the game as the action left it, not partway through", async () => {
      const { model } = start();

      model.state.update({ moves: 1 });
      model.snapshot.mockReturnValue(SNAPSHOT);
      await settle();

      expect(stored()?.snapshot).toEqual(SNAPSHOT);
    });

    it("saves a freshly dealt game", async () => {
      const { model } = start();
      await settle();
      storage.clear();

      model.emit("game-reset");
      await settle();

      expect(stored()).not.toBeNull();
    });

    it("follows the game on the table when another is dealt", async () => {
      const { catalog } = start();
      const dealt = createMockGameModel();
      catalog.deal(dealt);
      TestBed.tick();

      dealt.state.update({ score: 2 });
      await settle();

      expect(stored()?.snapshot.score).toBe(2);
    });
  });

  describe("once the game is won", () => {
    it("forgets it, so a reload deals afresh", async () => {
      const { model } = start();
      await settle();

      model.emit("game-won");
      await settle();

      expect(stored()).toBeNull();
    });

    it("does not save it again", async () => {
      const { model } = start();
      await settle();
      model.emit("game-won");

      model.state.update({ score: 100 });
      await settle();

      expect(stored()).toBeNull();
    });

    it("saves again once a new game is dealt", async () => {
      const { model } = start();
      model.emit("game-won");

      model.emit("game-reset");
      await settle();

      expect(stored()).not.toBeNull();
    });
  });

  // Builds before versions kept the game bare, with no version.
  describe("what a build before versions kept", () => {
    it("restores the game it kept", () => {
      storage.setItem(STORAGE_KEY, JSON.stringify(SAVED));

      const { model } = startOver();

      expect(model.restore).toHaveBeenCalledWith(SNAPSHOT);
    });

    it("keeps a fresh deal in place of a game it kept that cannot be read", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      storage.setItem(STORAGE_KEY, JSON.stringify({ gameId: "klondike" }));

      const { model } = startOver();

      expect(model.restore).not.toHaveBeenCalled();
      expect(stored()).toEqual({
        gameId: "klondike",
        options: { drawCount: 3, almostWin: 0 },
        snapshot: model.snapshot(),
        version: 1,
      });
    });
  });
});
