import { TestBed } from "@angular/core/testing";
import { FRAME_MS, playFor } from "@fz/core/testing";
import { MOST_LIFT } from "@fz/style/fuzzball";
import { ConfirmService } from "@fz/ui/confirm";
import { STILL, type Steer } from "../../rules/ship/ship";
import { FULL_STEP } from "../../rules/sparks/charge";
import { STATIC_HOLD_MS, STATIC_MOST, STATIC_STEPS } from "../../rules/tuning";
import { wavesOf } from "../../rules/waves/waves";
import {
  SPEC_WAVE,
  SPEC_WAVES,
  STRAY_WAVES,
  bringStraysHome,
  endRun,
  knockOneLoose,
  playToClear,
  provideSpecWaves,
  shoot,
  takeUpCharged,
} from "../../testing/play";
import { CLEARED_BUZZ, LOST_BUZZ } from "../../view/effects/haptics";
import { GameService } from "./game.service";
import {
  FIRE,
  clearedAt,
  gameAt,
  gameOver,
  startedAt,
  takenUp,
} from "./testing/game_harness";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("GameService, play signals and feedback", () => {
  describe("the crew", () => {
    it("flies a new run's crew in the first colors, and no one at home", () => {
      const game = TestBed.inject(GameService);

      expect(game.crew()).toMatchObject({ pilot: 0, tow: [1, 2], home: [] });
    });

    it("flies a stray brought home at once, in the next color, keeping it among those brought home", () => {
      const game = gameOver(STRAY_WAVES);

      bringStraysHome(game, 1);

      expect({
        crew: game.crew(),
        broughtHome: game.broughtHome(),
      }).toMatchObject({
        crew: { pilot: 0, tow: [1, 2, 3], home: [] },
        broughtHome: [3],
      });
    });

    it("keeps the pilots of the strays the run brings home, in the order they came", () => {
      const game = gameOver(STRAY_WAVES);

      bringStraysHome(game, 2);

      expect(game.broughtHome()).toEqual([3, 4]);
    });

    it("holds one a hit knocks loose apart from those aboard", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);

      knockOneLoose(game);

      expect({
        aboard: game.aboard(),
        tow: game.crew().tow,
        loose: game.loose(),
      }).toEqual({ aboard: 2, tow: [1], loose: [2] });
    });

    it("starts a new run with no strays brought home", () => {
      const game = gameOver(STRAY_WAVES);
      bringStraysHome(game, 1);
      endRun(game);

      game.tryAgain();

      expect(game.broughtHome()).toEqual([]);
    });
  });

  describe("static", () => {
    /** Where static's last step but full, ×4, starts. */
    const TOP_STEP = STATIC_STEPS[0].from;

    it("scores a new run's points once, on no step", () => {
      const game = TestBed.inject(GameService);

      expect([game.multiplier(), game.step()]).toEqual([1, 0]);
    });

    it("takes up a run with the static its field was kept with, before it goes on", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);

      takeUpCharged(game, 25);

      expect([game.multiplier(), game.step()]).toEqual([3, 2]);
    });

    it("keeps static through a pause, as its drain stands still", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      takeUpCharged(game, STATIC_STEPS[1].from);

      playFor(game, 2 * STATIC_HOLD_MS, STILL);

      expect([game.multiplier(), game.step()]).toEqual([3, 2]);
    });

    it("lays the next wave out with the static the run carries to it", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      const saved = game.saved();
      game.takeUp(takenUp(game, saved && { ...saved, charge: 25 }));
      game.resume();

      game.tick(FRAME_MS, shoot(game));

      expect([game.outcome(), game.multiplier()]).toEqual(["playing", 3]);
    });

    it("begins a new run with no static", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      takeUpCharged(game, TOP_STEP);

      const starting = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await starting;

      expect(game.multiplier()).toBe(1);
    });
  });

  describe("the pilot at the controls", () => {
    it("rests until its wave's field is first drawn", () => {
      const game = TestBed.inject(GameService);

      expect({ face: game.face(), lift: game.lift() }).toEqual({
        face: "rest",
        lift: 0,
      });
    });

    it("sleeps while its wave waits for the first move", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      game.tick(FRAME_MS, STILL);

      expect(game.face()).toBe("sleepy");
    });

    it("shows the face its field shows, set as the ship fires", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      game.tick(FRAME_MS, FIRE);

      expect(game.face()).toBe("set");
    });

    it("lifts its fur a step for each of static's past ×1, once a frame shows it", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      takeUpCharged(game, STATIC_STEPS[1].from);

      game.tick(FRAME_MS, STILL);

      expect(game.lift()).toBe(2);
    });

    it("lifts its fur on end at full static, no further than at ×4, on static's full step", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      takeUpCharged(game, STATIC_MOST);

      game.tick(FRAME_MS, STILL);

      expect({ lift: game.lift(), step: game.step() }).toEqual({
        lift: MOST_LIFT,
        step: FULL_STEP,
      });
    });

    it("looks happy over a cleared wave", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);

      expect(game.face()).toBe("happy");
    });
  });

  describe("the thrust", () => {
    /** Returns a steer that thrusts at full, as a held key does. */
    function thrusting(): Steer {
      return { ...STILL, thrust: 1 };
    }

    it("is held while the ship thrusts and its wave plays on", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      game.tick(FRAME_MS, thrusting());

      expect(game.thrusting()).toBe(true);
    });

    it("is let go once the ship coasts", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.tick(FRAME_MS, thrusting());

      game.tick(FRAME_MS, STILL);

      expect(game.thrusting()).toBe(false);
    });

    it("is let go as the wave pauses, the key still held", async () => {
      const game = await startedAt(SPEC_WAVE.gift);
      game.tick(FRAME_MS, thrusting());

      game.pause();
      game.tick(FRAME_MS, thrusting());

      expect(game.thrusting()).toBe(false);
    });

    it("is not held before the first move", async () => {
      const game = await gameAt(SPEC_WAVE.gift);

      expect(game.thrusting()).toBe(false);
    });
  });

  describe("the lodestone's hum", () => {
    /** Returns the game over a wave of one lodestone, its run waiting for its first move. */
    function lodestoneGame(): GameService {
      const [entry] = SPEC_WAVES;
      if (!entry) throw new Error("No waves");
      return gameOver(
        wavesOf([
          {
            ...entry.sector,
            waves: [
              {
                ...entry.data,
                rocks: [{ kind: "lodestone", size: "large", count: 1 }],
              },
            ],
          },
        ]),
      );
    }

    it("is held while a lodestone is on the field and its wave plays on", async () => {
      const game = lodestoneGame();
      await game.startAt(1);

      game.tick(FRAME_MS, shoot(game));

      expect(game.lodestoneHums()).toBe(true);
    });

    it("is not held before the first move", async () => {
      const game = lodestoneGame();

      await game.startAt(1);

      expect(game.lodestoneHums()).toBe(false);
    });

    it("is let go as the wave pauses", async () => {
      const game = lodestoneGame();
      await game.startAt(1);
      game.tick(FRAME_MS, shoot(game));

      game.pause();

      expect(game.lodestoneHums()).toBe(false);
    });

    it("is not held over a wave with no lodestone", async () => {
      const game = await startedAt(SPEC_WAVE.gift);

      expect(game.lodestoneHums()).toBe(false);
    });
  });

  describe("haptics", () => {
    let vibrate: ReturnType<typeof vi.fn<(pattern: VibratePattern) => boolean>>;

    beforeEach(() => {
      vibrate = vi.fn<(pattern: VibratePattern) => boolean>(() => true);
      Object.defineProperty(navigator, "vibrate", {
        value: vibrate,
        configurable: true,
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(navigator, "vibrate");
    });

    it("buzzes the phone once, firmly, as a hit knocks one of the crew loose", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);

      knockOneLoose(game);

      expect(vibrate.mock.calls).toEqual([[LOST_BUZZ]]);
    });

    it("buzzes the phone twice, lightly, as a wave is cleared", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      playToClear(game);

      expect(vibrate.mock.calls).toEqual([[CLEARED_BUZZ]]);
    });

    it("buzzes nothing, and goes on, where the phone can't buzz", async () => {
      const game = await startedAt(SPEC_WAVE.pebble);
      Reflect.deleteProperty(navigator, "vibrate");

      knockOneLoose(game);

      expect(game.aboard()).toBe(2);
    });
  });
});
