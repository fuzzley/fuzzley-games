import { TestBed } from "@angular/core/testing";
import { itemAt } from "@fz/core/records";
import { dealing } from "@fz/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { type Game, newGame } from "../../rules/game/game";
import { SHAKE_COST } from "../../rules/game/scoring";
import { reportedGameOf, savedGameOf } from "../../rules/run/saved_game";
import { type GoldenGame, goldenGamesOf } from "../../testing/golden";
import { goldenScript } from "../../testing/replay";
import { COUNT_STEP_MS } from "./countdown";
import { GameService } from "./game.service";
import { SAVED_GAME } from "./saved_game";
import { SavedGameService } from "./saved_game.service";
import { playScripted } from "./testing/scripted";

/** How long a frame of the board takes, as a spec plays one. */
const FRAME_MS = 16;

/** Golden games of three players, each played through saved halfway and taken up after a reload. */
const SAVED_HALFWAY: readonly (readonly [string, GoldenGame])[] = [
  ["a new player's short game", itemAt(goldenGamesOf("new"), 5)],
  ["a casual player's game", itemAt(goldenGamesOf("casual"), 0)],
  ["a careful player's game", itemAt(goldenGamesOf("careful"), 0)],
];

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(storage),
      { provide: GAME_RANDOM, useValue: () => 0.5 },
    ],
  });
});

/** Stores a game as a player's browser would hold it. */
function store(value: unknown): void {
  storage.setItem(SAVED_GAME.key, JSON.stringify(value));
}

/** Returns the game as stored, or null. */
function stored(): unknown {
  return JSON.parse(storage.getItem(SAVED_GAME.key) ?? "null");
}

/** Returns a game as storage keeps it, its version among its fields. */
function keptOf(game: Game): Readonly<Record<string, unknown>> {
  return { version: SAVED_GAME.version, ...savedGameOf(game) };
}

/** Returns a game a bug report carried as storage keeps it, marked so. */
function reportedKeptOf(game: Game): Readonly<Record<string, unknown>> {
  return { ...keptOf(game), reported: true };
}

/** Returns a game as a player leaves one: its first clump in play, and 1,200 points. */
function left(): Game {
  const game = newGame(1);
  game.score = 1200;
  return game;
}

/** Starts the service, as the app does as the page loads, and returns the game. */
function start(): GameService {
  TestBed.inject(SavedGameService);
  TestBed.tick();
  return TestBed.inject(GameService);
}

/** Returns the game started at Play, and kept. */
function started(): GameService {
  const game = start();
  game.command("go");
  TestBed.tick();
  return game;
}

/** Moves a game on, a frame at a time, for about so long, and lets what it keeps be written. */
function playFor(game: GameService, ms: number): void {
  for (let played = 0; played < ms; played += FRAME_MS) {
    game.tick(FRAME_MS, () => undefined);
  }
  TestBed.tick();
}

/** Plays out the count back into play, a frame for each of its numbers' steps. */
function countOut(game: GameService): void {
  game.tick(COUNT_STEP_MS, () => undefined);
  game.tick(COUNT_STEP_MS, () => undefined);
  game.tick(COUNT_STEP_MS, () => undefined);
}

/** Plays the game a golden game's script, from where it stands to its end or until `stop` says. */
function playGolden(
  game: GameService,
  golden: GoldenGame,
  stop?: () => boolean,
): void {
  playScripted(
    game,
    TestBed.inject(AnnouncerService),
    goldenScript(golden),
    stop,
  );
  TestBed.tick();
}

/**
 * Loads the page again: a fresh app, each new game dealt a golden game's
 * seed, over the storage the last left.
 */
function reload(golden: GoldenGame): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideMemoryStorage(storage),
      { provide: GAME_RANDOM, useValue: dealing(golden.seed) },
    ],
  });
}

describe("SavedGameService", () => {
  describe("keeping", () => {
    it("keeps nothing while a game waits for Play", () => {
      start();

      expect(stored()).toBeNull();
    });

    it("keeps a game as it starts", () => {
      const game = started();

      expect(stored()).toEqual(keptOf(game.game()));
    });

    it("keeps the game again as a clump comes to rest", () => {
      const game = started();

      game.command({ type: "drop" });
      playFor(game, FRAME_MS);

      expect(stored()).toEqual(keptOf(game.game()));
    });

    it("keeps the game again as the clump goes into the pocket", () => {
      const game = started();

      game.command({ type: "pocket" });
      playFor(game, FRAME_MS);

      expect(stored()).toEqual(keptOf(game.game()));
    });

    it("keeps the game again as the pile is shaken", () => {
      const ready = left();
      ready.static = SHAKE_COST;
      store(keptOf(ready));
      const game = start();
      game.resume();
      countOut(game);
      TestBed.tick();

      game.command({ type: "shake" });
      playFor(game, FRAME_MS);

      expect({ shakes: game.game().shakes, stored: stored() }).toEqual({
        shakes: 1,
        stored: keptOf(game.game()),
      });
    });

    it("keeps a reported game loaded over a paused one, marked as a bug report's", async () => {
      store(keptOf(left()));
      const game = start();
      const reported = newGame(2);

      const loaded = game.load(reported, false);
      TestBed.inject(ConfirmService).accept();
      await loaded;
      TestBed.tick();

      expect(stored()).toEqual(reportedKeptOf(reported));
    });

    it("forgets a paused game once a new game takes its place", async () => {
      const game = started();
      game.pause();
      TestBed.tick();

      const begun = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await begun;
      TestBed.tick();

      expect(stored()).toBeNull();
    });

    it("doesn't write the game at every move", () => {
      const game = started();
      const kept = stored();

      game.command({ type: "move", by: 1 });
      playFor(game, FRAME_MS);

      expect(stored()).toEqual(kept);
    });

    it("keeps the game where it stands as it pauses", () => {
      const game = started();
      playFor(game, 3000);

      game.pause();
      TestBed.tick();

      expect(stored()).toEqual(keptOf(game.game()));
    });

    it("forgets the game once it ends", () => {
      TestBed.overrideProvider(GAME_RANDOM, {
        useValue: dealing(itemAt(goldenGamesOf("new"), 5).seed),
      });
      const game = started();

      playGolden(game, itemAt(goldenGamesOf("new"), 5));

      expect({ ended: game.ended(), stored: stored() }).toEqual({
        ended: true,
        stored: null,
      });
    });
  });

  describe("taking up", () => {
    it("takes up the game kept as the page loads, paused", () => {
      store(keptOf(left()));

      const game = start();

      expect({
        outcome: game.outcome(),
        kept: savedGameOf(game.game()),
        reported: game.reported(),
      }).toEqual({
        outcome: "paused",
        kept: savedGameOf(left()),
        reported: false,
      });
    });

    it("takes up a game kept marked as a bug report's as one", () => {
      store(reportedKeptOf(left()));

      const game = start();

      expect({
        kept: savedGameOf(game.game()),
        reported: game.reported(),
      }).toEqual({ kept: savedGameOf(left()), reported: true });
    });

    it("starts afresh, keeping nothing, where what was kept can't be trusted", () => {
      store({ version: SAVED_GAME.version, score: "lots" });

      const game = start();

      expect({ outcome: game.outcome(), stored: stored() }).toEqual({
        outcome: "ready",
        stored: null,
      });
    });
  });

  describe("a game saved halfway, reloaded and taken up", () => {
    it.each(SAVED_HALFWAY)("ends as one never saved: %s", (_, golden) => {
      reload(golden);
      const never = started();
      playGolden(never, golden);
      const end = reportedGameOf(never.game());
      const halfway = Math.floor(end.clumps / 2);
      reload(golden);
      const saved = started();
      playGolden(saved, golden, () => saved.game().clumps >= halfway);
      reload(golden);

      const game = start();
      const takenUpAt = game.game().clumps;
      game.resume();
      playGolden(game, golden);

      expect({
        takenUpAt,
        ended: game.ended(),
        game: reportedGameOf(game.game()),
      }).toEqual({ takenUpAt: halfway, ended: true, game: end });
    });
  });
});
