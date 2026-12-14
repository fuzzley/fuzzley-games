import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { ConfirmService } from "@fz/ui/confirm";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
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
