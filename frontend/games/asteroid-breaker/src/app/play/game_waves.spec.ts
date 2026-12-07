import { TestBed } from "@angular/core/testing";
import { FRAME_MS, playFor, playUntil } from "@fz/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { fillFor } from "../../rules/field/fill";
import { STILL } from "../../rules/ship/ship";
import { CLEAN_POINTS, CLEAR_POINTS } from "../../rules/tuning";
import { endlessWave } from "../../rules/waves/endless";
import { isEndless, wavesOf } from "../../rules/waves/waves";
import {
  SECTOR_WAVES,
  SPEC_WAVE,
  SPEC_WAVES,
  clearIn,
  clearToNext,
  playToClear,
  pressOn,
  provideSpecWaves,
  shoot,
} from "../../testing/play";
import { CLEARED_MS } from "../../view/effects/flourishes/timing";
import { constellationAt } from "../../view/field/specks";
import { TALLY_COUNT_MS } from "../../view/tally";
import { GameService } from "./game.service";
import {
  FIRE,
  TURN,
  clearedAt,
  endedAt,
  flush,
  gameAt,
  gameOver,
  said,
  takenUp,
} from "./testing/game_harness";

/** The points the specs' medium stone and its two small pieces score. */
const PEBBLE_POINTS = 100;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("GameService, waves and cards", () => {
  describe("clearing a wave", () => {
    it("adds up the wave's points for its card", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      playToClear(game);

      expect(game.tally()).toEqual({
        rocks: PEBBLE_POINTS,
        sparks: 0,
        static: 0,
        strays: 0,
        cleared: CLEAR_POINTS,
        clean: CLEAN_POINTS,
      });
    });

    it("opens the card at the next frame where the player prefers less motion", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);

      game.tick(FRAME_MS, STILL);

      expect(game.clearedOpen()).toBe(true);
    });

    describe("where motion is welcome", () => {
      beforeEach(() => {
        installFakeViewport(1024, 768);
      });

      it("waits for the last shards to fly before the card", async () => {
        const game = await clearedAt(SPEC_WAVE.pebble);

        game.tick(CLEARED_MS - 1, STILL);

        expect(game.clearedOpen()).toBe(false);
      });
    });

    it("stays on the wave cleared until its card shows", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);

      game.nextWave();

      expect(game.wave().number).toBe(SPEC_WAVE.pebble);
    });

    it("goes on to the next wave once the card shows, laid out afresh to wait for its first move, and says which it is", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      clearToNext(game);

      expect({
        wave: game.wave().number,
        outcome: game.outcome(),
        steps: game.frame().field.steps,
        clearedOpen: game.clearedOpen(),
        said: said(),
      }).toEqual({
        wave: SPEC_WAVE.gift,
        outcome: "ready",
        steps: 0,
        clearedOpen: false,
        said: "Wave 2, Gift. 1 rock.",
      });
    });

    it("goes on to the next wave at Enter", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      game.tick(FRAME_MS, STILL);

      game.command("go");

      expect(game.wave().number).toBe(SPEC_WAVE.gift);
    });

    it("takes what was held as the wave was cleared as no move in the next", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      playUntil(game, () => FIRE, game.clearedOpen);
      game.nextWave();

      game.tick(FRAME_MS, FIRE);

      expect(game.outcome()).toBe("ready");
    });

    it("starts the next wave at a fresh move", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      playUntil(game, () => STILL, game.clearedOpen);
      game.nextWave();

      game.tick(FRAME_MS, FIRE);

      expect(game.outcome()).toBe("playing");
    });

    it("goes on into Endless past the last wave, and says so", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      clearToNext(game);

      expect({
        number: game.wave().number,
        endless: isEndless(game.wave()),
        said: /^A new sector: Endless\. From wave 4\. .+ Wave 4, Endless\. \d+ rocks\. It starts when you fly\.$/.test(
          said(),
        ),
      }).toEqual({ number: SPEC_WAVE.last + 1, endless: true, said: true });
    });

    it.each([
      ["a sector's first wave", SPEC_WAVE.pebble, false],
      ["the last sector's last", SPEC_WAVE.last, true],
      ["Endless's first", SPEC_WAVE.last + 1, false],
    ])("calls %s before Endless or not", async (_, wave, before) => {
      const game = await gameAt(wave);

      expect(game.beforeEndless()).toBe(before);
    });

    it("calls the last wave of a sector but the last not before Endless", () => {
      const game = gameOver(SECTOR_WAVES);

      expect(game.beforeEndless()).toBe(false);
    });

    it("lays an Endless wave made from the run's seed, its constellation among the stars", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      clearToNext(game);

      const { seed } = game.run();
      const { field, constellation } = game.frame();
      const made = endlessWave(seed, SPEC_WAVE.last + 1);
      expect({
        rocks: field.rocks.filter((rock) => rock.live).length,
        constellation,
      }).toEqual({
        rocks: fillFor(made, field.torus).rocks.reduce(
          (sum, rocks) => sum + rocks.count,
          0,
        ),
        constellation: constellationAt(seed, SPEC_WAVE.last + 1),
      });
    });

    it("lays no constellation in a sector's wave", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      expect(game.frame().constellation).toBeNull();
    });

    it("plays a sector's wave in the place its sector names", async () => {
      const [entry] = SPEC_WAVES;
      if (!entry) throw new Error("No waves");
      TestBed.configureTestingModule({
        providers: provideSpecWaves(
          wavesOf([{ ...entry.sector, id: "storm" }]),
        ),
      });
      const game = await gameAt(SPEC_WAVE.pebble);

      expect(game.frame().place).toBe("storm");
    });

    it("names the place the wave after is played in, its sector's", () => {
      const [near, far] = SECTOR_WAVES;
      if (!near || !far) throw new Error("No waves");
      const game = gameOver(
        wavesOf([
          { ...near.sector, id: "inner-belt" },
          { ...far.sector, id: "iron-reach" },
        ]),
      );

      expect(game.placeAfter()).toBe("iron-reach");
    });

    it("says a sector's last wave ends its sector", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      expect(game.frame().endsSector).toBe(true);
    });

    it("says a sector's last wave ends it, though another sector follows", () => {
      const game = gameOver(SECTOR_WAVES);

      expect(game.frame().endsSector).toBe(true);
    });

    it("says no other wave of a sector ends it", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      expect(game.frame().endsSector).toBe(false);
    });

    it("says no Endless wave ends a sector", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      clearToNext(game);

      expect(game.frame().endsSector).toBe(false);
    });

    it("plays a spec's sector's wave, which has no place of its own, in the first sector's", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      expect(game.frame().place).toBe("inner-belt");
    });

    it("plays an Endless wave in Endless's place", async () => {
      const game = await gameAt(SPEC_WAVE.last);

      clearToNext(game);

      expect(game.frame().place).toBe("endless");
    });

    it("keeps a wave's entry past the last as the run changes", async () => {
      const game = await gameAt(SPEC_WAVE.last);
      clearToNext(game);
      const wave = game.wave();

      game.tick(FRAME_MS, TURN);

      expect({ outcome: game.outcome(), wave: game.wave() }).toEqual({
        outcome: "playing",
        wave,
      });
    });
  });

  describe("the Cleared card", () => {
    it("names the wave the run goes on to", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);

      expect(game.waveAfter().number).toBe(SPEC_WAVE.gift);
    });

    it("shows its sum whole at once where the player prefers less motion", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      clearIn(game);

      expect(game.tallyMs()).toBe(TALLY_COUNT_MS);
    });

    describe("where motion is welcome", () => {
      beforeEach(() => {
        installFakeViewport(1024, 768);
      });

      it("counts its sum up by the frames' time once it shows", async () => {
        const game = await gameAt(SPEC_WAVE.pebble);
        clearIn(game);
        const opened = game.tallyMs();

        game.tick(100, STILL);

        expect(game.tallyMs()).toBe(opened + 100);
      });

      it("counts its sum up no further than whole", async () => {
        const game = await gameAt(SPEC_WAVE.pebble);
        clearIn(game);

        playFor(game, TALLY_COUNT_MS + 100, STILL);

        expect(game.tallyMs()).toBe(TALLY_COUNT_MS);
      });

      it("counts the next wave's sum up from nothing", async () => {
        const game = await gameAt(SPEC_WAVE.pebble);
        clearIn(game);
        playFor(game, TALLY_COUNT_MS, STILL);
        game.nextWave();

        clearIn(game);

        expect(game.tallyMs()).toBe(FRAME_MS);
      });
    });
  });

  describe("one press going on", () => {
    it("goes on to the next wave at a flight key or a press on the field, which starts it", async () => {
      const game = await clearedAt(SPEC_WAVE.pebble);
      game.tick(FRAME_MS, STILL);

      pressOn(game);

      expect({
        wave: game.wave().number,
        outcome: game.outcome(),
        card: game.sectorCard(),
      }).toEqual({ wave: SPEC_WAVE.gift, outcome: "playing", card: null });
    });

    it("lays no card over a wave gone on to within a sector", async () => {
      const game = await gameAt(SPEC_WAVE.pebble);

      clearToNext(game);

      expect({ outcome: game.outcome(), card: game.sectorCard() }).toEqual({
        outcome: "ready",
        card: null,
      });
    });
  });

  describe("the sector's card", () => {
    it("opens a new run's first wave, waiting for its first move, and says so", () => {
      const game = TestBed.inject(GameService);

      expect({ card: game.sectorCard(), said: said() }).toEqual({
        card: {
          opensRun: true,
          kicker: "A new game",
          name: "Specs",
          waves: "Waves 1 to 3",
          news: [],
          wave: "Wave 1, Pebble",
        },
        said: "A new game: Specs. Waves 1 to 3. Wave 1, Pebble. 1 rock. It starts when you fly.",
      });
    });

    it("opens every run begun, and says so", async () => {
      const game = await gameAt(SPEC_WAVE.gift);

      expect({ card: game.sectorCard()?.wave, said: said() }).toEqual({
        card: "Wave 2, Gift",
        said: "A new game: Specs. Waves 1 to 3. Wave 2, Gift. 1 rock. It starts when you fly.",
      });
    });

    it("goes as the first move starts the wave", () => {
      const game = TestBed.inject(GameService);

      game.tick(FRAME_MS, shoot(game));

      expect(game.sectorCard()).toBeNull();
    });

    it("opens a sector the run goes on to, and says so with the wave", () => {
      const game = gameOver(SECTOR_WAVES);

      clearToNext(game);

      expect({ card: game.sectorCard(), said: said() }).toEqual({
        card: {
          opensRun: false,
          kicker: "A new sector",
          name: "Far",
          waves: "Waves 2 to 3",
          news: [],
          wave: "Wave 2, Far",
        },
        said: "A new sector: Far. Waves 2 to 3. Wave 2, Far. 1 rock. It starts when you fly.",
      });
    });

    it("stays over a sector's first wave through the frame after the press that went on to it, held", () => {
      const game = gameOver(SECTOR_WAVES);
      clearIn(game);

      pressOn(game);

      expect({
        wave: game.wave().number,
        outcome: game.outcome(),
        card: game.sectorCard()?.name,
      }).toEqual({ wave: 2, outcome: "ready", card: "Far" });
    });

    it("goes at a fresh move after the press that went on", () => {
      const game = gameOver(SECTOR_WAVES);
      clearIn(game);
      pressOn(game);
      game.tick(FRAME_MS, STILL);

      game.tick(FRAME_MS, shoot(game));

      expect({ outcome: game.outcome(), card: game.sectorCard() }).toEqual({
        outcome: "playing",
        card: null,
      });
    });

    it("stays over a run a key or a press starts, held until a fresh move", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      game.closeResult();
      game.command("go");
      await flush();

      game.tick(FRAME_MS, shoot(game));

      expect({
        outcome: game.outcome(),
        card: game.sectorCard()?.kicker,
        said: said(),
      }).toEqual({
        outcome: "ready",
        card: "A new game",
        said: "A new game: Specs. Waves 1 to 3. Wave 1, Pebble. 1 rock. It starts when you fly.",
      });
    });

    it("goes at a fresh move after the key or the press that started the run", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      game.closeResult();
      game.command("go");
      await flush();
      game.tick(FRAME_MS, shoot(game));
      game.tick(FRAME_MS, STILL);

      game.tick(FRAME_MS, shoot(game));

      expect(game.outcome()).toBe("playing");
    });

    it("holds no move over a run begun but by a key or a press", async () => {
      const game = await endedAt(SPEC_WAVE.pebble);
      game.closeResult();
      await game.newGame();

      game.tick(FRAME_MS, shoot(game));

      expect(game.outcome()).toBe("playing");
    });

    it("stays over a sector's first wave taken up, as a key or a press goes on with it, and says it", () => {
      const game = gameOver(SECTOR_WAVES);
      clearIn(game);
      game.takeUp(takenUp(game, game.saved(), SECTOR_WAVES));
      game.command("go");

      game.tick(FRAME_MS, shoot(game));

      expect({
        outcome: game.outcome(),
        card: game.sectorCard()?.name,
        said: said(),
      }).toEqual({
        outcome: "ready",
        card: "Far",
        said: "Resumed. A new sector: Far. Waves 2 to 3. Wave 2, Far. 1 rock. It starts when you fly.",
      });
    });
  });
});
