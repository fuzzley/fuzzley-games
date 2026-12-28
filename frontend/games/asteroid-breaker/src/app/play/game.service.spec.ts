import { TestBed } from "@angular/core/testing";
import { randomSeed } from "@fz/core/random";
import { FRAME_MS, playUntil } from "@fz/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { DialogComponent } from "@fz/ui/dialog";
import { render } from "@testing-library/angular";
import type { SavedGame } from "../../rules/run/saved_game";
import { STILL } from "../../rules/ship/ship";
import { STEP_MS } from "../../rules/stepper";
import { FIELD_SHORT_SIDE, FIRST_CREW } from "../../rules/tuning";
import {
  SECTOR_WAVES,
  SPEC_RANDOM,
  SPEC_WAVE,
  STRAY_WAVES,
  bringStraysHome,
  clearToNext,
  endRun,
  playToClear,
  provideSpecWaves,
  shoot,
} from "../../testing/play";
import { BAIL_OUT_MS } from "../../view/effects/flourishes/timing";
import { SettingsService } from "../settings/settings.service";
import { GameService } from "./game.service";
import {
  BOARD,
  SQUARE,
  TURN,
  WIDE,
  clearedAt,
  endedAt,
  flush,
  gameAt,
  gameOver,
  said,
  startedAt,
  takenUp,
} from "./testing/game_harness";

/** What a run has of its own as it begins: no static, its pilot at rest, no cards, nothing set. */
const BEGUN_OWN = {
  multiplier: 1,
  step: 0,
  face: "rest",
  lift: 0,
  tally: null,
  clearedOpen: false,
  tallyMs: 0,
  newBest: false,
  clearedAll: false,
  broughtHome: [],
  loose: [],
  resultOpen: false,
  resultClosed: false,
};

/** Returns what the run on the board has of its own: its static, its pilot's face and fur, its cards and what it set. */
function ownOf(game: GameService): Record<string, unknown> {
  return {
    multiplier: game.multiplier(),
    step: game.step(),
    face: game.face(),
    lift: game.lift(),
    tally: game.tally(),
    clearedOpen: game.clearedOpen(),
    tallyMs: game.tallyMs(),
    newBest: game.newBest(),
    clearedAll: game.clearedAll(),
    broughtHome: game.broughtHome(),
    loose: game.loose(),
    resultOpen: game.resultOpen(),
    resultClosed: game.resultClosed(),
  };
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("GameService", () => {
  describe("a new run", () => {
    it("starts a visit's first run at the speed the settings keep", () => {
      TestBed.inject(SettingsService).update({ speed: "fast" });

      const game = TestBed.inject(GameService);

      expect(game.speed()).toBe("fast");
    });

    it("waits at the first wave for its first move, with the first crew aboard and no points", () => {
      const game = TestBed.inject(GameService);

      expect({
        outcome: game.outcome(),
        wave: game.wave().number,
        speed: game.speed(),
        aboard: game.aboard(),
        score: game.score(),
      }).toEqual({
        outcome: "ready",
        wave: 1,
        speed: "normal",
        aboard: FIRST_CREW,
        score: 0,
      });
    });

    it("starts its wave at the first move, and says which it is", () => {
      const game = TestBed.inject(GameService);

      game.tick(FRAME_MS, shoot(game));

      expect({ outcome: game.outcome(), said: said() }).toEqual({
        outcome: "playing",
        said: "Wave 1, Pebble. 1 rock.",
      });
    });

    it("takes its seed from the game's random, and strews its place's stars from it", () => {
      const game = TestBed.inject(GameService);

      expect([game.run().seed, game.frame().seed]).toEqual([
        randomSeed(SPEC_RANDOM),
        randomSeed(SPEC_RANDOM),
      ]);
    });
  });

  describe("time", () => {
    it("steps the field as often as a frame's time holds a step", () => {
      const game = TestBed.inject(GameService);

      game.tick(10.5 * STEP_MS, shoot(game));

      expect(game.frame().field.steps).toBe(10);
    });

    it("draws between steps as far as the time left over goes", () => {
      const game = TestBed.inject(GameService);

      game.tick(1.25 * STEP_MS, shoot(game));

      expect(game.frame().alpha).toBeCloseTo(0.25);
    });
  });

  describe("pausing", () => {
    it("pauses the wave in play, and says so", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      game.pause();

      expect({ outcome: game.outcome(), said: said() }).toEqual({
        outcome: "paused",
        said: "Paused. Score 0. Press Enter to resume.",
      });
    });

    it("goes on at Enter, and says so", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.pause();

      game.command("go");

      expect({ outcome: game.outcome(), said: said() }).toEqual({
        outcome: "playing",
        said: "Resumed.",
      });
    });

    it("has nothing to pause before the first move", () => {
      const game = TestBed.inject(GameService);

      game.pause();

      expect(game.outcome()).toBe("ready");
    });

    it("has nothing to pause before the next wave's first move", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);

      game.pause();

      expect(game.outcome()).toBe("ready");
    });
  });

  describe("before the board is drawn", () => {
    it("keeps a paused run paused at Enter or Resume", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.pause();
      game.setDrawn(false);

      game.command("go");
      game.resume();

      expect(game.outcome()).toBe("paused");
    });

    it("stays on a cleared wave", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      game.tick(FRAME_MS, STILL);
      game.setDrawn(false);

      game.nextWave();

      expect(game.wave().number).toBe(SPEC_WAVE.pebble);
    });

    it("goes on once the board is drawn", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.pause();
      game.setDrawn(false);

      game.setDrawn(true);
      game.resume();

      expect(game.outcome()).toBe("playing");
    });
  });

  describe("the room", () => {
    it("lays a wave waiting for its first move out again on a new room", () => {
      const game = TestBed.inject(GameService);

      game.setRoom(WIDE, BOARD);

      expect(game.frame().field.torus.width).toBeGreaterThan(FIELD_SHORT_SIDE);
    });

    it("keeps the field where the room keeps its shape", () => {
      const game = TestBed.inject(GameService);
      const frame = game.frame();

      game.setRoom(SQUARE, BOARD);

      expect(game.frame()).toBe(frame);
    });

    it("stretches a paused wave to a new room, keeping its field", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.pause();
      const { field } = game.frame();

      game.setRoom(WIDE, BOARD);

      expect({
        kept: game.frame().field === field,
        wide: field.torus.width > FIELD_SHORT_SIDE,
      }).toEqual({ kept: true, wide: true });
    });

    it("stretches a wave to a room it changed to in play, as it pauses", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.setRoom(WIDE, BOARD);

      game.pause();

      expect(game.frame().field.torus.width).toBeGreaterThan(FIELD_SHORT_SIDE);
    });

    it("leaves a wave in play as it is, and shapes the next for the room", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      game.setRoom(WIDE, BOARD);
      const during = game.frame().field.torus.width;

      clearToNext(game);

      expect({
        during,
        next: game.frame().field.torus.width > FIELD_SHORT_SIDE,
      }).toEqual({ during: FIELD_SHORT_SIDE, next: true });
    });
  });

  describe("the end of a run", () => {
    it("ends once a hit comes with no one in tow, and says so", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      endRun(game);

      expect({
        ended: game.ended(),
        aboard: game.aboard(),
        said: said(),
      }).toEqual({
        ended: true,
        aboard: 0,
        said: "Game over. Score 60, on wave 1. New best.",
      });
    });

    it("says a run from the first wave cleared all thirty as it ends", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      clearToNext(game);
      clearToNext(game);

      endRun(game);

      expect(said()).toMatch(/All 30 waves cleared\.$/);
    });

    it("opens the result card at the next frame where the player prefers less motion", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);

      game.tick(FRAME_MS, STILL);

      expect(game.resultOpen()).toBe(true);
    });

    it("holds the result card's wait while a dialog is open, and waits out the rest once it closes", async () => {
      installFakeViewport(1024, 768);
      const { rerender } = await render(DialogComponent, {
        inputs: { open: false },
      });
      const game = await endedAt(SPEC_WAVE.pebble);
      game.tick(BAIL_OUT_MS - 100, STILL);
      await rerender({ inputs: { open: true } });
      game.tick(2 * BAIL_OUT_MS, STILL);
      const behindDialog = game.resultOpen();
      await rerender({ inputs: { open: false } });
      game.tick(99, STILL);
      const before = game.resultOpen();

      game.tick(1, STILL);

      expect({ behindDialog, before, after: game.resultOpen() }).toEqual({
        behindDialog: false,
        before: false,
        after: true,
      });
    });

    it("puts the result card away", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      game.tick(FRAME_MS, STILL);

      game.closeResult();

      expect({ open: game.resultOpen(), closed: game.resultClosed() }).toEqual({
        open: false,
        closed: true,
      });
    });

    it("starts another run at Enter once the result card is put away", async () => {
      const game = await endedAt(SPEC_WAVE.gift);
      const ended = game.run();
      game.closeResult();

      game.command("go");
      await flush();

      expect({
        newId: game.run().id > ended.id,
        outcome: game.outcome(),
        wave: game.wave().number,
      }).toEqual({ newId: true, outcome: "ready", wave: SPEC_WAVE.gift });
    });

    it("starts nothing, and says nothing, at a key before the result card is put away", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      const ended = game.run();
      const lastWords = said();

      game.command("toggle");
      game.command("go");
      await flush();

      expect({ run: game.run(), said: said() }).toEqual({
        run: ended,
        said: lastWords,
      });
    });

    it("tries again from the wave the run started at, with the first crew", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      endRun(game);

      game.tryAgain();

      expect({
        outcome: game.outcome(),
        wave: game.wave().number,
        aboard: game.aboard(),
      }).toEqual({
        outcome: "ready",
        wave: SPEC_WAVE.pebble,
        aboard: FIRST_CREW,
      });
    });

    it("names the sector the run started in, which trying again starts at", () => {
      const game = gameOver(SECTOR_WAVES);

      clearToNext(game);

      expect({
        wave: game.wave().sector.name,
        first: game.firstSector().name,
      }).toEqual({ wave: "Far", first: "Near" });
    });

    it("tries nothing again while the run goes on", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      const run = game.run();

      game.tryAgain();

      expect(game.run()).toBe(run);
    });
  });

  describe("a new game", () => {
    it("starts a new run without asking while none is under way", async () => {
      const game = TestBed.inject(GameService);

      const started = await game.newGame();

      expect({
        started,
        asked: TestBed.inject(ConfirmService).isOpen(),
        runs: game.runs(),
      }).toEqual({ started: true, asked: false, runs: 1 });
    });

    it("starts at the wave the last run started at", async () => {
      const game = await gameAt(SPEC_WAVE.gift);

      await game.newGame();

      expect(game.wave().number).toBe(SPEC_WAVE.gift);
    });

    it("asks before it throws away the run under way", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      void game.newGame();

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new game?",
        confirmLabel: "New game",
      });
    });

    it("asks before it throws away a wave just cleared", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);

      void game.newGame();

      expect(TestBed.inject(ConfirmService).isOpen()).toBe(true);
    });

    it("asks before it throws away the next wave waiting for its first move", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);

      void game.newGame();

      expect(TestBed.inject(ConfirmService).isOpen()).toBe(true);
    });

    it("keeps the run under way when the player backs out", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      const before = game.run();

      const starting = game.newGame();
      TestBed.inject(ConfirmService).cancel();

      expect({ started: await starting, run: game.run() }).toEqual({
        started: false,
        run: before,
      });
    });

    it("throws the run away once the player agrees, and lays its wave out afresh", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.tick(10.5 * STEP_MS, STILL);
      const before = game.run();

      const starting = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await starting;

      expect({
        newId: game.run().id > before.id,
        outcome: game.outcome(),
        steps: game.frame().field.steps,
        alpha: game.frame().alpha,
      }).toEqual({
        newId: true,
        outcome: "ready",
        steps: 0,
        alpha: 0,
      });
    });

    it("forgets the last run's tally and its result card", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      endRun(game);
      game.tick(FRAME_MS, STILL);

      game.tryAgain();

      expect({ tally: game.tally(), resultOpen: game.resultOpen() }).toEqual({
        tally: null,
        resultOpen: false,
      });
    });

    it("forgets that the last run's result card was put away", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      game.tick(FRAME_MS, STILL);
      game.closeResult();

      game.tryAgain();

      expect(game.resultClosed()).toBe(false);
    });

    it("counts each run begun", async () => {
      const game = TestBed.inject(GameService);

      await game.startAt(SPEC_WAVE.gift);
      await game.startAt(SPEC_WAVE.pebble);

      expect(game.runs()).toBe(2);
    });
  });

  describe("one run after another", () => {
    /**
     * Returns the game with a run over the strays' wave begun by a turn, and
     * that run as kept then.
     */
    function begunAndKept(): { game: GameService; saved: SavedGame | null } {
      const game = gameOver(STRAY_WAVES);
      game.tick(FRAME_MS, TURN);
      return { game, saved: game.saved() };
    }

    /** Brings a stray home and clears the strays' wave, the one written, until its card shows. */
    function clearWithStray(game: GameService): void {
      bringStraysHome(game, 1);
      playToClear(game);
      playUntil(game, () => STILL, game.clearedOpen);
    }

    /**
     * Brings a stray home, clears every written wave, and ends the run until
     * its result card shows.
     */
    function endWithAllCleared(game: GameService): void {
      clearWithStray(game);
      game.nextWave();
      endRun(game);
      playUntil(game, () => STILL, game.resultOpen);
    }

    it("tries again with none of the last run's static, cards or marks", () => {
      const game = gameOver(STRAY_WAVES);
      endWithAllCleared(game);

      game.tryAgain();

      expect(ownOf(game)).toEqual(BEGUN_OWN);
    });

    it("takes up a run with none of the last run's static, cards or marks", () => {
      const { game, saved } = begunAndKept();
      endWithAllCleared(game);

      game.takeUp(takenUp(game, saved, STRAY_WAVES));

      expect(ownOf(game)).toEqual(BEGUN_OWN);
    });

    it("takes up a run with none of the card over the last run's wave cleared", () => {
      const { game, saved } = begunAndKept();
      clearWithStray(game);

      game.takeUp(takenUp(game, saved, STRAY_WAVES));

      expect(ownOf(game)).toEqual(BEGUN_OWN);
    });

    it("takes up a run with none of the last run's result card put away", () => {
      const { game, saved } = begunAndKept();
      endWithAllCleared(game);
      game.closeResult();

      game.takeUp(takenUp(game, saved, STRAY_WAVES));

      expect(ownOf(game)).toEqual(BEGUN_OWN);
    });
  });
});
