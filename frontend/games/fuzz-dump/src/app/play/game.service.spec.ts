import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { COUNT_STEP_MS } from "./countdown";
import { GameService } from "./game.service";

/** Returns the game, its board drawn. */
function drawnGame(): GameService {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  return game;
}

/** Returns the game in play, its board drawn. */
function playingGame(): GameService {
  const game = drawnGame();
  game.command("go");
  return game;
}

/** Moves a game on by a frame's time, hearing nothing of its events. */
function tickFor(game: GameService, deltaMs: number): void {
  game.tick(deltaMs, () => undefined);
}

/** Returns the game paused in play, its board drawn, the sounds it asked for so far taken. */
function pausedGame(): GameService {
  const game = playingGame();
  game.pause();
  game.takeSounds();
  return game;
}

/** Returns the game counting back into play from 3, the sounds it asked for so far taken. */
function countingGame(): GameService {
  const game = pausedGame();
  game.resume();
  game.takeSounds();
  return game;
}

/** How long a frame of the board takes, as a spec plays one. */
const FRAME_MS = 16;

/** Moves a game on, a frame of `FRAME_MS` at a time, for about so long. */
function playFor(game: GameService, ms: number): void {
  for (let played = 0; played < ms; played += FRAME_MS) {
    tickFor(game, FRAME_MS);
  }
}

/** Plays out the count back into play, a frame for each of its numbers' steps. */
function countOut(game: GameService): void {
  tickFor(game, COUNT_STEP_MS);
  tickFor(game, COUNT_STEP_MS);
  tickFor(game, COUNT_STEP_MS);
}

/** Returns the column of the clump in play's box, as the rules show it. */
function clumpColumn(game: GameService): number | undefined {
  return game.shown().clump?.at.x;
}

describe("GameService", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_RANDOM, useValue: () => 0.5 }],
    });
  });

  describe("a new game", () => {
    it("waits for Play under the start card, its tray shown empty", () => {
      const game = TestBed.inject(GameService);

      expect({
        outcome: game.outcome(),
        card: game.card(),
        squares: game.shown().tray.length,
        filled: game.shown().tray.filter((cell) => cell !== null),
      }).toEqual({
        outcome: "ready",
        card: { what: "start" },
        squares: COLUMNS * ROWS,
        filled: [],
      });
    });

    it("says nothing on the line", () => {
      expect(TestBed.inject(GameService).line()).toBeNull();
    });

    it("lets neither Pocket nor Shake be used before play", () => {
      const game = TestBed.inject(GameService);

      expect([game.canPocket(), game.canShake()]).toEqual([false, false]);
    });

    it("asks first while a game is under way, and starts afresh once told to", async () => {
      const game = playingGame();

      const started = game.newGame();
      TestBed.inject(ConfirmService).accept();

      expect({ started: await started, outcome: game.outcome() }).toEqual({
        started: true,
        outcome: "ready",
      });
    });

    it("keeps the game under way when the question is cancelled", async () => {
      const game = playingGame();

      const started = game.newGame();
      TestBed.inject(ConfirmService).cancel();

      expect({ started: await started, outcome: game.outcome() }).toEqual({
        started: false,
        outcome: "playing",
      });
    });
  });

  describe("play", () => {
    it("starts at Play, the card gone, once the board is drawn", () => {
      const game = playingGame();

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "playing",
        card: null,
      });
    });

    it("waits for the board to be drawn before it starts", () => {
      const game = TestBed.inject(GameService);
      game.setDrawn(false);

      game.command("go");

      expect(game.outcome()).toBe("ready");
    });

    it("pauses under the paused card", () => {
      const game = playingGame();

      game.command("toggle");

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "paused",
        card: { what: "paused" },
      });
    });
  });

  describe("a pause", () => {
    it("says the game is paused, with the score", () => {
      const game = playingGame();

      game.pause();

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Paused. Score 0. Press Enter to resume.",
      );
    });

    it("lets go of a way held, so the clump doesn't slide on once the game goes on", () => {
      const game = playingGame();
      game.command({ type: "hold", way: "left" });
      tickFor(game, 16);
      const held = clumpColumn(game);

      game.pause();
      game.resume();
      countOut(game);
      playFor(game, 500);

      expect(clumpColumn(game)).toBe(held);
    });
  });

  describe("the count back into play", () => {
    it("shows 3 at Resume, the run in play", () => {
      const game = pausedGame();

      game.resume();

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "playing",
        card: { what: "counting", count: 3 },
      });
    });

    it("counts 2, then 1, a number at each step", () => {
      const game = countingGame();

      tickFor(game, COUNT_STEP_MS);
      const two = game.card();
      tickFor(game, COUNT_STEP_MS);

      expect([two, game.card()]).toEqual([
        { what: "counting", count: 2 },
        { what: "counting", count: 1 },
      ]);
    });

    it("goes on with the game once it is done, saying so", () => {
      const game = countingGame();

      countOut(game);

      expect({
        card: game.card(),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ card: null, said: "Resumed." });
    });

    it("stands the play still while it counts", () => {
      const game = countingGame();

      countOut(game);

      expect(game.playMs()).toBe(0);
    });

    it("takes no move while it counts", () => {
      const game = countingGame();
      const before = clumpColumn(game);

      game.command({ type: "move", by: 1 });
      countOut(game);
      tickFor(game, 16);

      expect(clumpColumn(game)).toBe(before);
    });

    it("keeps a hold made while it counts for when the game goes on", () => {
      const game = countingGame();
      const before = clumpColumn(game) ?? 0;

      game.command({ type: "hold", way: "left" });
      countOut(game);
      tickFor(game, 16);

      expect(clumpColumn(game)).toBe(before - 1);
    });

    it("lets the clump move only once it is done", () => {
      const game = countingGame();
      const moving = [game.moving()];

      countOut(game);

      expect([...moving, game.moving()]).toEqual([false, true]);
    });

    it("lets neither Pocket nor Shake be used while it counts", () => {
      const game = countingGame();

      expect([game.canPocket(), game.canShake()]).toEqual([false, false]);
    });

    it.each(["pause", "toggle"] as const)(
      "pauses again at %s while it counts",
      (command) => {
        const game = countingGame();
        tickFor(game, COUNT_STEP_MS);

        game.command(command);

        expect({ outcome: game.outcome(), card: game.card() }).toEqual({
          outcome: "paused",
          card: { what: "paused" },
        });
      },
    );

    it("counts from 3 again at Resume after it was paused", () => {
      const game = countingGame();
      tickFor(game, COUNT_STEP_MS);
      game.pause();

      game.resume();

      expect(game.card()).toEqual({ what: "counting", count: 3 });
    });
  });

  describe("the cards' sounds", () => {
    it("start a game at Play with the start sound", () => {
      const game = drawnGame();

      game.command("go");

      expect(game.takeSounds()).toEqual(["start"]);
    });

    it("pause with the pause sound", () => {
      const game = playingGame();
      game.takeSounds();

      game.pause();

      expect(game.takeSounds()).toEqual(["pause"]);
    });

    it("count each number with the count sound, and go on with the resume sound", () => {
      const game = pausedGame();

      game.resume();
      const three = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);
      const two = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);
      const one = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);

      expect([three, two, one, game.takeSounds()]).toEqual([
        ["count"],
        ["count"],
        ["count"],
        ["resume"],
      ]);
    });

    it("are each taken once", () => {
      const game = drawnGame();
      game.command("go");
      game.takeSounds();

      expect(game.takeSounds()).toEqual([]);
    });
  });

  describe("time", () => {
    it("moves the play on by each frame's time while in play", () => {
      const game = playingGame();

      tickFor(game, 16);
      tickFor(game, 16);

      expect(game.playMs()).toBe(32);
    });

    it("stands still while the game waits for Play or is paused", () => {
      const game = drawnGame();

      tickFor(game, 16);
      game.command("go");
      game.command("pause");
      tickFor(game, 16);

      expect(game.playMs()).toBe(0);
    });
  });
});
