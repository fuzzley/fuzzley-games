import { TestBed } from "@angular/core/testing";
import { formatPoints } from "@fz/core/format";
import { FRAME_MS, playFor } from "@fz/core/testing";
import { ConfirmService } from "@fz/ui/confirm";
import type { Rock } from "../../rules/rocks/rocks";
import { RULES_VERSION, type SpeedStats } from "../../rules/run/stats";
import { STILL, type Steer } from "../../rules/ship/ship";
import { WAVES, type WaveEntry, wavesOf } from "../../rules/waves/waves";
import { speedOf } from "../../testing/field_picture";
import {
  SECTOR_WAVES,
  SPEC_WAVE,
  STRAY_WAVES,
  bringStraysHome,
  clearToNext,
  endRun,
  playToClear,
  provideSpecWaves,
  shoot,
} from "../../testing/play";
import { SettingsService } from "../settings/settings.service";
import { ProgressService } from "../stats/progress.service";
import { StatsService } from "../stats/stats.service";
import { GameService } from "./game.service";
import {
  TURN,
  anotherGame,
  endedAt,
  gameAt,
  gameOver,
  resetTuning,
  said,
  startedAt,
  takenUp,
  tune,
} from "./testing/game_harness";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("GameService, records, speed and tuning", () => {
  describe("the records", () => {
    /** Returns the records at Normal, the specs' runs' speed. */
    function atNormal(): SpeedStats {
      return TestBed.inject(StatsService).stats().speeds.normal;
    }

    it("counts no run before its first wave's first move", async () => {
      await gameAt(SPEC_WAVE.gift);

      expect(atNormal().runs).toBe(0);
    });

    it("counts a run as its first wave starts", async () => {
      await startedAt(SPEC_WAVE.gift);

      expect(atNormal().runs).toBe(1);
    });

    it("counts the run no more as the next wave starts", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);

      game.tick(FRAME_MS, TURN);

      expect({ outcome: game.outcome(), runs: atNormal().runs }).toEqual({
        outcome: "playing",
        runs: 1,
      });
    });

    it("keeps that a run from the first wave cleared all thirty as it clears the last", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      clearToNext(game);

      playToClear(game);

      expect(atNormal().clearedAll).toBe(true);
    });

    it("starts a new run as none that has cleared all thirty", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      clearToNext(game);
      playToClear(game);

      const starting = game.startAt(SPEC_WAVE.pebble);
      TestBed.inject(ConfirmService).accept();
      await starting;

      expect(game.clearedAll()).toBe(false);
    });

    it("keeps no run from a later wave as one that cleared all thirty, as many waves on", async () => {
      const game = await gameAt(SPEC_WAVE.gift);
      clearToNext(game);
      clearToNext(game);

      playToClear(game);

      expect(atNormal().clearedAll).toBe(false);
    });

    it("keeps Endless shut while the last written wave is played", () => {
      const game = gameOver(STRAY_WAVES);

      bringStraysHome(game, 1);

      expect(TestBed.inject(ProgressService).isOpen("endless")).toBe(false);
    });

    it("opens Endless as the last written wave is cleared", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      playToClear(game);

      expect(TestBed.inject(ProgressService).isOpen("endless")).toBe(true);
    });

    it("keeps an ended run's score and the wave it was lost on, and calls it a new best", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);

      endRun(game);

      expect({
        normal: atNormal(),
        best: game.best(),
        newBest: game.newBest(),
        said: said(),
      }).toEqual({
        normal: {
          runs: 1,
          best: game.score(),
          bestRules: RULES_VERSION,
          furthest: 2,
          strays: 0,
          clearedAll: false,
        },
        best: game.score(),
        newBest: true,
        said: `Game over. Score ${formatPoints(game.score())}, on wave 2. New best.`,
      });
    });

    it("keeps the sector's best of a run started there", async () => {
      const game = await endedAt(SPEC_WAVE.gift);

      expect(TestBed.inject(StatsService).stats().sectors).toEqual({
        specs: { normal: game.score() },
      });
    });

    it("calls a run that scores no more than the best no new best", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      endRun(game);
      await game.startAt(SPEC_WAVE.gift);

      endRun(game);

      expect(game.newBest()).toBe(false);
    });

    it("forgets the last run's new best as a run begins", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      clearToNext(game);
      endRun(game);

      await game.newGame();

      expect(game.newBest()).toBe(false);
    });

    it("counts the strays brought home", () => {
      const game = gameOver(STRAY_WAVES);

      bringStraysHome(game, 2);

      expect(atNormal().strays).toBe(2);
    });

    it("keeps the first sector as the run's first wave starts", () => {
      const game = gameOver(SECTOR_WAVES);

      game.tick(FRAME_MS, shoot(game));

      expect(TestBed.inject(ProgressService).reached()).toEqual(
        new Set(["near"]),
      );
    });

    it("keeps the next sector as a run reaches it", () => {
      const game = gameOver(SECTOR_WAVES);

      clearToNext(game);

      expect(TestBed.inject(ProgressService).reached()).toEqual(
        new Set(["near", "far"]),
      );
    });

    it("keeps nothing of a run flown on numbers the debug menu tuned", async () => {
      const game = TestBed.inject(GameService);
      tune("rockSpeed", 1.5);
      await game.startAt(SPEC_WAVE.pebble);

      clearToNext(game);
      clearToNext(game);
      clearToNext(game);
      endRun(game);

      expect({
        normal: atNormal(),
        reached: TestBed.inject(ProgressService).reached(),
        newBest: game.newBest(),
        clearedAll: game.clearedAll(),
      }).toEqual({
        normal: {
          runs: 0,
          best: 0,
          bestRules: RULES_VERSION,
          furthest: 0,
          strays: 0,
          clearedAll: false,
        },
        reached: new Set(),
        newBest: false,
        clearedAll: false,
      });
    });

    it("keeps the records of a run whose numbers were put back before its first move", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);
      tune("rockSpeed", 1.5);
      resetTuning();

      game.tick(FRAME_MS, shoot(game));

      expect(atNormal().runs).toBe(1);
    });

    it("counts no strays a run flown on tuned numbers brings home", () => {
      const game = gameOver(STRAY_WAVES);
      tune("rockSpeed", 1.5);

      bringStraysHome(game, 1);

      expect(atNormal().strays).toBe(0);
    });

    it("keeps the records again from a run begun after a retuned one", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      tune("rockSpeed", 1.5);
      game.tick(FRAME_MS, STILL);
      resetTuning();
      endRun(game);

      await game.startAt(SPEC_WAVE.gift);
      game.tick(FRAME_MS, shoot(game));

      expect(atNormal().runs).toBe(2);
    });

    it("keeps the records of a run taken up after one flown on tuned numbers", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      const saved = game.saved();
      tune("rockSpeed", 1.5);
      game.tick(FRAME_MS, STILL);
      resetTuning();

      game.takeUp(takenUp(game, saved));
      game.resume();
      endRun(game);

      expect(atNormal().furthest).toBe(SPEC_WAVE.gift);
    });
  });

  describe("a change of speed", () => {
    it("keeps the new speed in the settings", async () => {
      const game = await gameAt(SPEC_WAVE.gift);

      await game.changeSpeed("relaxed");

      expect(TestBed.inject(SettingsService).settings().speed).toBe("relaxed");
    });

    it("keeps the speed in the settings as it was when the player backs out", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      const starting = game.changeSpeed("relaxed");
      TestBed.inject(ConfirmService).cancel();
      await starting;

      expect(TestBed.inject(SettingsService).settings().speed).toBe("normal");
    });

    it("starts a run at the speed, at the wave the last run started at, without asking while none is under way", async () => {
      const game = await gameAt(SPEC_WAVE.gift);

      const started = await game.changeSpeed("fast");

      expect({
        started,
        asked: TestBed.inject(ConfirmService).isOpen(),
        speed: game.speed(),
        wave: game.wave().number,
        runs: game.runs(),
      }).toEqual({
        started: true,
        asked: false,
        speed: "fast",
        wave: SPEC_WAVE.gift,
        runs: 2,
      });
    });

    it("names the speed as it asks before it throws away the run under way", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      void game.changeSpeed("relaxed");

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new Relaxed game?",
        confirmLabel: "New game",
      });
    });

    it("keeps the run under way when the player backs out", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      const before = game.run();

      const starting = game.changeSpeed("relaxed");
      TestBed.inject(ConfirmService).cancel();

      expect({ started: await starting, run: game.run() }).toEqual({
        started: false,
        run: before,
      });
    });

    it("starts the run at the speed once the player agrees", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      const starting = game.changeSpeed("fast");
      TestBed.inject(ConfirmService).accept();
      await starting;

      expect({ speed: game.speed(), outcome: game.outcome() }).toEqual({
        speed: "fast",
        outcome: "ready",
      });
    });
  });

  describe("the debug menu's numbers", () => {
    /** Thrust held, nose up, for the ship's top speed. */
    const FULL_THRUST: Readonly<Steer> = { ...STILL, thrust: 1 };

    /** Returns the ship's speed, or 0 with none in play. */
    function shipSpeed(game: GameService): number {
      const { ship } = game.frame().field;
      return ship ? speedOf(ship) : 0;
    }

    /** Returns the places and the velocities of the field's whole rocks. */
    function rocksOf(game: GameService): Pick<Rock, "x" | "y" | "vx" | "vy">[] {
      return game
        .frame()
        .field.rocks.filter((rock) => rock.live)
        .map(({ x, y, vx, vy }) => ({ x, y, vx, vy }));
    }

    /**
     * Returns the waves with only the game's first, laid out as a wall,
     * whose rocks, from the specs' seed, come at the waiting ship at twice
     * the rocks' speed unless they are laid out for it.
     */
    function firstWaveAsWall(): WaveEntry[] {
      const [entry] = WAVES;
      if (!entry) throw new Error("No waves");
      return wavesOf([
        { ...entry.sector, waves: [{ ...entry.data, formation: "wall" }] },
      ]);
    }

    /** Returns the velocities of the field's whole rocks, across first. */
    function rockVelocities(game: GameService): number[] {
      return rocksOf(game).flatMap(({ vx, vy }) => [vx, vy]);
    }

    it("tune the field in play at once, its rocks in flight among it", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      const before = rockVelocities(game);

      tune("rockSpeed", 2);

      expect(rockVelocities(game)).toEqual(before.map((v) => v * 2));
    });

    it("fly the ship in play as tuned", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);

      tune("topSpeed", 6);
      playFor(game, 1000, FULL_THRUST);

      expect(shipSpeed(game)).toBeCloseTo(6);
    });

    it("lay a wave waiting for its first move out again for the rocks' speed tuned, as one laid out for it", () => {
      TestBed.configureTestingModule({
        providers: provideSpecWaves(firstWaveAsWall()),
      });
      const game = TestBed.inject(GameService);

      tune("rockSpeed", 2);

      expect(rocksOf(game)).toEqual(rocksOf(anotherGame()));
    });

    it("tune every wave after the one in play", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      tune("topSpeed", 6);

      clearToNext(game);
      playFor(game, 1000, FULL_THRUST);

      expect(shipSpeed(game)).toBeCloseTo(6);
    });

    it("go back to tuning.ts's on the field in play at a reset", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      const before = rockVelocities(game);
      tune("thrust", 40);
      tune("rockSpeed", 2);

      resetTuning();

      expect(rockVelocities(game)).toEqual(before);
    });
  });
});
