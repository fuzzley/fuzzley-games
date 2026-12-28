import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { ConfirmService } from "@fz/ui/confirm";
import {
  MemoryStorage,
  provideMemoryStorage,
  setPageVisibility,
} from "@fz/ui/testing";
import { layOut } from "../../rules/field/field";
import type { RunMarks } from "../../rules/run/run";
import { SPEEDS } from "../../rules/speed";
import { STEP_MS } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { STILL, type Steer } from "../../rules/you/steer";
import {
  type RecordedGame,
  recordedGame,
  steersIn,
} from "../../testing/replay";
import { playToLanding, startPlay } from "../../testing/start_play";
import { SettingsService } from "../settings/settings.service";
import { GameService } from "./game.service";
import { SAVED_GAME } from "./saved_game";
import { SavedGameService } from "./saved_game.service";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  loadPage();
});

/** Loads the page, for the first time or again: a fresh app over what the browser keeps, each new game's field laid out from a seed. */
function loadPage(seed = 1): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(storage),
      // Drawn in the middle of the seed's share of the numbers from 0 to 1.
      { provide: GAME_RANDOM, useValue: () => (seed + 0.5) / 2 ** 32 },
    ],
  });
}

/** Starts the service, as the app does as the page loads, and returns the game. */
function start(): GameService {
  TestBed.inject(SavedGameService);
  TestBed.tick();
  return TestBed.inject(GameService);
}

/** Returns the game under way, its player having started it, and lets what is kept of it be written. */
function started(): GameService {
  const game = start();
  startPlay(game);
  TestBed.tick();
  return game;
}

/** Returns the entry stored, or null. */
function stored(): unknown {
  return JSON.parse(storage.getItem(SAVED_GAME.key) ?? "null");
}

/** Returns the entry a game is stored as where it now stands. */
function entryOf(game: GameService): unknown {
  return JSON.parse(
    JSON.stringify({ version: SAVED_GAME.version, ...game.saved() }),
  );
}

/** Moves a game on, a frame to each step, by what its player asks for in each. */
function playSteers(game: GameService, steers: readonly Steer[]): void {
  for (const steer of steers) game.tick(STEP_MS, steer, () => undefined);
}

/** Loads the page for a recorded game, from its seed and at its speed, and returns the game. */
function loadFor({ seed, speed }: RecordedGame): GameService {
  loadPage(seed);
  TestBed.inject(SettingsService).update({ speed });
  return start();
}

describe("SavedGameService", () => {
  describe("keeping", () => {
    it("keeps nothing while a game waits for the first move", () => {
      start();

      expect(stored()).toBeNull();
    });

    it("keeps a game as it starts", () => {
      const game = started();

      expect(stored()).toEqual(entryOf(game));
    });

    it("keeps it again as the next wave's flock comes, and not at the steps before", () => {
      const recorded = recordedGame("New", "normal");
      const game = loadFor(recorded);
      const written = vi.spyOn(storage, "setItem");

      for (const steer of steersIn(recorded)) {
        playSteers(game, [steer]);
        TestBed.tick();
        if (game.wave() === 2) break;
      }

      const saves = written.mock.calls.filter(
        ([key]) => key === SAVED_GAME.key,
      );
      expect({ wave: game.wave(), saves: saves.length }).toEqual({
        wave: 2,
        saves: 2,
      });
      expect(stored()).toEqual(entryOf(game));
    });

    it.each<[string, (game: GameService) => void]>([
      [
        "as it pauses",
        (game) => {
          game.pause();
          TestBed.tick();
        },
      ],
      [
        "as the page is hidden",
        () => {
          setPageVisibility("hidden");
        },
      ],
    ])("keeps it where it stands %s", (_, leave) => {
      const game = started();
      playSteers(game, Array<Steer>(30).fill({ ...STILL, way: 1 }));

      leave(game);

      expect(game.frame().field.steps).toBe(31);
      expect(stored()).toEqual(entryOf(game));
    });

    it("keeps a game taken up over one paused on the same wave", () => {
      const game = started();
      game.pause();
      TestBed.tick();

      game.takeUp({
        marks: { tuned: false, reported: true },
        field: layOut(1, "slow", PINNED_TUNING),
      });
      TestBed.tick();

      expect(stored()).toMatchObject({ reported: true });
      expect(stored()).toEqual(entryOf(game));
    });

    it("forgets it once it ends", () => {
      const game = started();

      playToLanding(game);
      TestBed.tick();

      expect(stored()).toBeNull();
    });

    it("forgets it once a new game takes its place", async () => {
      const game = started();

      const begun = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await begun;
      TestBed.tick();

      expect(stored()).toBeNull();
    });
  });

  describe("taking up", () => {
    it.each<[string, RunMarks]>([
      ["the player's own", { tuned: false, reported: false }],
      ["a bug report's", { tuned: false, reported: true }],
      ["played on tuned numbers", { tuned: true, reported: false }],
    ])("takes up a game that was %s, paused, still marked so", (_, marks) => {
      const left = start();
      left.takeUp({ marks, field: layOut(1, "slow", PINNED_TUNING) });
      TestBed.tick();
      const entry = stored();
      loadPage();

      const game = start();

      expect(game.outcome()).toBe("paused");
      expect(entry).toMatchObject(marks);
      expect(entryOf(game)).toEqual(entry);
    });

    it("starts afresh, keeping nothing, where what was kept can't be trusted", () => {
      storage.setItem(
        SAVED_GAME.key,
        JSON.stringify({ version: SAVED_GAME.version, field: "lots" }),
      );

      const game = start();

      expect({ outcome: game.outcome(), stored: stored() }).toEqual({
        outcome: "ready",
        stored: null,
      });
    });
  });

  it.each(SPEEDS)(
    "has a game left in mid-wave at %s go on after a reload as if never left",
    (speed) => {
      const recorded = recordedGame("New", speed);
      const steers = steersIn(recorded);
      // Left before a step its player asks for something in, as the first step after a pause must.
      const left = steers.findIndex(
        ({ sparks }, step) => sparks && step >= steers.length / 2,
      );
      const never = loadFor(recorded);
      playSteers(never, steers);
      const end = never.reported();
      const before = loadFor(recorded);
      playSteers(before, steers.slice(0, left));
      const { flock, steps } = before.frame().field;
      setPageVisibility("hidden");
      loadPage();

      const game = start();
      const takenUpAt = game.frame().field.steps;
      game.resume();
      playSteers(game, steers.slice(left));

      expect({ midWave: flock !== null, takenUpAt }).toEqual({
        midWave: true,
        takenUpAt: steps,
      });
      expect(game.ended()).toBe(true);
      expect(game.reported()).toEqual(end);
    },
  );
});
