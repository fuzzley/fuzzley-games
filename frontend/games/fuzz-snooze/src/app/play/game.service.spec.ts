import { TestBed } from "@angular/core/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import type { RunCommand } from "@fz/game-ui/run_lifecycle";
import { ConfirmService } from "@fz/ui/confirm";
import { DialogComponent } from "@fz/ui/dialog";
import { render } from "@testing-library/angular";
import { type Field, layOut } from "../../rules/field/field";
import type { KeptGame } from "../../rules/run/saved_game";
import { type Speed, tuningAt } from "../../rules/speed";
import { STEP_MS } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { STILL, type Steer } from "../../rules/you/steer";
import { playToLanding } from "../../testing/start_play";
import { PINNED_FEEL } from "../../view/feel";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { TuningService } from "../debug/tuning.service";
import { SettingsService } from "../settings/settings.service";
import { RecordsService, type SpeedRecords } from "../stats/records.service";
import { GameService } from "./game.service";

/** The steering of a player who asks for something, which starts a game. */
const PRESSING: Steer = { ...STILL, way: 1 };

/** The steering of a player who holds sparks and stays where they are, which wakes some of a flock, and leaves the rest to land. */
const SPARKING: Steer = { ...STILL, sparks: true };

/** Lets every promise the game waits on settle. */
async function settled(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Moves a game on by a time, steered as given, hearing nothing. */
function tickFor(
  game: GameService,
  deltaMs: number,
  steer: Steer = STILL,
): void {
  game.tick(deltaMs, steer, () => undefined);
}

/** Returns the game, its board drawn. */
function drawnGame(): GameService {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  return game;
}

/** Returns the game under way, its first step taken. */
function playingGame(): GameService {
  const game = drawnGame();
  tickFor(game, STEP_MS, PRESSING);
  return game;
}

/** Returns a game at a speed as it is read back from where it was kept, its field a new one's with some of it changed. */
function kept(speed: Speed, change: Partial<Field> = {}): KeptGame {
  return {
    marks: { tuned: false, reported: false },
    field: { ...layOut(1, speed, PINNED_TUNING), ...change },
  };
}

/** Returns the steps the game on the board has taken. */
function stepsOf(game: GameService): number {
  return game.frame().field.steps;
}

/** Returns the numbers the debug menu tunes. */
function numbers(): TuningService["numbers"] {
  return TestBed.inject(TuningService).numbers;
}

/** Returns what a screen reader was last told. */
function announced(): string {
  return TestBed.inject(AnnouncerService).message();
}

describe("GameService", () => {
  it("waits for the player's first key or touch", () => {
    const game = drawnGame();

    tickFor(game, 3 * STEP_MS);

    expect({ outcome: game.outcome(), steps: stepsOf(game) }).toEqual({
      outcome: "ready",
      steps: 0,
    });
  });

  it("starts as the player asks for something, and steps the field by the time that goes by", () => {
    const game = drawnGame();

    tickFor(game, 3 * STEP_MS, PRESSING);

    expect({ outcome: game.outcome(), steps: stepsOf(game) }).toEqual({
      outcome: "playing",
      steps: 3,
    });
  });

  it("waits for the board to be drawn", () => {
    const game = TestBed.inject(GameService);
    game.setDrawn(false);

    tickFor(game, STEP_MS, PRESSING);

    expect(game.outcome()).toBe("ready");
  });

  it("goes on with the time of play while the field waits, a stalled frame no more than its steps", () => {
    const game = drawnGame();

    tickFor(game, 10);
    tickFor(game, 5000);

    expect(game.frame().playMs).toBeCloseTo(10 + 5 * STEP_MS);
  });

  it("stands still while paused", () => {
    const game = playingGame();
    const { playMs } = game.frame();

    game.command("pause");
    tickFor(game, STEP_MS, PRESSING);

    expect({
      outcome: game.outcome(),
      steps: stepsOf(game),
      playMs: game.frame().playMs,
    }).toEqual({ outcome: "paused", steps: 1, playMs });
  });

  it("goes on after a pause, still until a fresh key or touch", () => {
    const game = playingGame();
    const held = TestBed.inject(SHARED_HELD_WAYS);
    game.command("pause");
    held.press("ArrowRight", ["right"]);

    game.command("go");
    tickFor(game, STEP_MS);

    expect({
      outcome: game.outcome(),
      steps: stepsOf(game),
      side: held.side,
    }).toEqual({ outcome: "playing", steps: 1, side: 0 });
  });

  it("stays paused until the board is drawn, however soon it is asked to go on", () => {
    const game = TestBed.inject(GameService);
    game.setDrawn(false);
    game.takeUp(kept("normal"));

    game.resume();

    expect(game.outcome()).toBe("paused");
  });

  it("leaves what is held alone when a game under way is asked to go on", () => {
    const game = playingGame();
    const held = TestBed.inject(SHARED_HELD_WAYS);
    held.press("ArrowRight", ["right"]);

    game.command("go");

    expect({ outcome: game.outcome(), side: held.side }).toEqual({
      outcome: "playing",
      side: 1,
    });
  });

  it("says how far the field is from one step to the next", () => {
    const game = drawnGame();

    tickFor(game, 1.5 * STEP_MS, PRESSING);

    expect(game.frame().alpha).toBeCloseTo(0.5);
  });

  it("lets go of what is held as another game starts", async () => {
    const game = drawnGame();
    const held = TestBed.inject(SHARED_HELD_WAYS);
    held.press("ArrowRight", ["right"]);
    held.pressJolt();

    await game.newGame();

    expect({ side: held.side, jolt: held.takePresses().jolt }).toEqual({
      side: 0,
      jolt: false,
    });
  });

  it("starts another game once the player agrees to lose the one under way", async () => {
    const game = playingGame();
    vi.spyOn(TestBed.inject(ConfirmService), "ask").mockResolvedValue(true);

    const started = await game.newGame();

    expect({
      started,
      outcome: game.outcome(),
      steps: stepsOf(game),
      runs: game.runs(),
    }).toEqual({ started: true, outcome: "ready", steps: 0, runs: 1 });
  });

  it("keeps the game under way when the player would rather", async () => {
    const game = playingGame();
    vi.spyOn(TestBed.inject(ConfirmService), "ask").mockResolvedValue(false);

    const started = await game.newGame();

    expect({ started, steps: stepsOf(game) }).toEqual({
      started: false,
      steps: 1,
    });
  });

  it("lets go of all that is held as the player looks away, though there is nothing to pause", () => {
    const game = drawnGame();
    const held = TestBed.inject(SHARED_HELD_WAYS);
    held.press("ArrowRight", ["right"]);

    game.pause();

    expect({ outcome: game.outcome(), side: held.side }).toEqual({
      outcome: "ready",
      side: 0,
    });
  });

  describe("has a screen reader told", () => {
    it("of the first wave as the player's first move starts the game", () => {
      const game = drawnGame();
      tickFor(game, STEP_MS);
      const whileWaiting = announced();

      tickFor(game, STEP_MS, PRESSING);

      expect({ whileWaiting, started: announced() }).toEqual({
        whileWaiting: "",
        started: "Wave 1, Two pillows. 14 sleepyheads.",
      });
    });

    it("that the flock is low, and nothing of its landing, even as the card opens to say it", () => {
      const game = playingGame();
      playToLanding(game);

      tickFor(game, PINNED_FEEL.endCardMs);

      expect({ card: game.resultOpen(), said: announced() }).toEqual({
        card: true,
        said: "The flock is low.",
      });
    });

    it("where the game stands as it pauses", () => {
      const game = playingGame();

      game.pause();

      expect(announced()).toBe(
        "Paused on wave 1. Score 0. Press Enter to resume.",
      );
    });

    it("nothing anew by a pause of a paused game", () => {
      const game = playingGame();
      game.pause();
      TestBed.inject(AnnouncerService).clear();

      game.pause();

      expect(announced()).toBe("");
    });

    it("of each game's first wave alone, none left over from the one before", async () => {
      const game = drawnGame();
      tickFor(game, STEP_MS);
      await game.newGame();

      tickFor(game, STEP_MS, PRESSING);

      expect(announced()).toBe("Wave 1, Two pillows. 14 sleepyheads.");
    });
  });

  it("plays each game at the speed set as it begins", async () => {
    TestBed.inject(SettingsService).update({ speed: "slow" });
    const game = drawnGame();
    const first = game.frame().field.speed;
    TestBed.inject(SettingsService).update({ speed: "normal" });

    await game.newGame();

    expect([first, game.frame().field.speed]).toEqual(["slow", "normal"]);
  });

  describe("changing the speed", () => {
    it("starts a game at it, which the settings keep", async () => {
      const game = drawnGame();

      const started = await game.changeSpeed("slow");

      expect({
        started,
        playedAt: game.frame().field.speed,
        kept: TestBed.inject(SettingsService).settings().speed,
        runs: game.runs(),
      }).toEqual({ started: true, playedAt: "slow", kept: "slow", runs: 1 });
    });

    it("starts it in place of the game under way once the player agrees", async () => {
      const game = playingGame();
      vi.spyOn(TestBed.inject(ConfirmService), "ask").mockResolvedValue(true);

      const started = await game.changeSpeed("slow");

      expect({
        started,
        outcome: game.outcome(),
        steps: stepsOf(game),
        playedAt: game.frame().field.speed,
      }).toEqual({
        started: true,
        outcome: "ready",
        steps: 0,
        playedAt: "slow",
      });
    });

    it("asks before it throws away the game under way, naming the speed", () => {
      const game = playingGame();

      void game.changeSpeed("slow");

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new Slow game?",
        confirmLabel: "New game",
      });
    });

    it("goes by the speed of the game on the board, not the settings', where they differ", async () => {
      const game = drawnGame();
      game.takeUp(kept("slow"));

      const started = await game.changeSpeed("slow");

      expect({
        started,
        asked: TestBed.inject(ConfirmService).isOpen(),
        kept: TestBed.inject(SettingsService).settings().speed,
      }).toEqual({ started: false, asked: false, kept: "slow" });
    });

    it("asks before it loses a game taken up at another speed than the settings', though they have the one chosen", () => {
      const game = drawnGame();
      game.takeUp(kept("slow"));

      void game.changeSpeed("normal");

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Start a new Normal game?",
      });
    });

    it("keeps the game and the speed when the player would rather", async () => {
      const game = playingGame();
      vi.spyOn(TestBed.inject(ConfirmService), "ask").mockResolvedValue(false);

      const started = await game.changeSpeed("slow");

      expect({
        started,
        steps: stepsOf(game),
        kept: TestBed.inject(SettingsService).settings().speed,
      }).toEqual({ started: false, steps: 1, kept: "normal" });
    });
  });

  describe("taking up a game that was kept", () => {
    it("puts it on the board, paused, and says so", () => {
      const game = drawnGame();

      game.takeUp(kept("slow", { steps: 90, wave: 4, score: 1240 }));

      const { steps, speed } = game.frame().field;
      expect({
        outcome: game.outcome(),
        steps,
        speed,
        wave: game.wave(),
        runs: game.runs(),
        announced: announced(),
      }).toEqual({
        outcome: "paused",
        steps: 90,
        speed: "slow",
        wave: 4,
        runs: 1,
        announced: "Paused on wave 4. Score 1,240. Press Enter to resume.",
      });
    });

    it("puts one that was over there as over, under its card at once", () => {
      const game = drawnGame();

      game.takeUp(kept("normal", { over: true, wave: 12, score: 16_200 }));

      expect({
        outcome: game.outcome(),
        card: game.resultOpen(),
        end: game.lastEnd(),
      }).toEqual({
        outcome: "over",
        card: true,
        end: { wave: 12, score: 16_200, newBest: false },
      });
    });

    it("asks before a report's takes the place of the game under way", async () => {
      const game = playingGame();
      const loading = game.load(kept("slow"));
      const asked = TestBed.inject(ConfirmService).prompt().title;

      TestBed.inject(ConfirmService).cancel();

      expect({
        asked,
        loaded: await loading,
        speed: game.frame().field.speed,
      }).toEqual({ asked: "Load this game?", loaded: false, speed: "normal" });
    });
  });

  describe("the records", () => {
    /** Returns the records kept at a speed. */
    function recordsAt(speed: Speed): SpeedRecords {
      return TestBed.inject(RecordsService).records()[speed];
    }

    it("take a game's score at the speed it was played at", () => {
      TestBed.inject(SettingsService).update({ speed: "slow" });
      const game = playingGame();
      TestBed.inject(SettingsService).update({ speed: "normal" });

      playToLanding(game, SPARKING);

      const { score } = game.frame().field;
      expect(score).toBeGreaterThan(0);
      expect({ slow: recordsAt("slow"), normal: recordsAt("normal") }).toEqual({
        slow: { best: score, played: 1 },
        normal: { best: 0, played: 0 },
      });
    });

    it("take it once, however long the board shows the end", () => {
      const game = playingGame();
      playToLanding(game);

      tickFor(game, STEP_MS);

      expect(recordsAt("normal").played).toBe(1);
    });

    it("take nothing of a game played on tuned numbers, though they are put back", () => {
      const game = playingGame();
      numbers().tune("slideSpeed", 7);
      tickFor(game, STEP_MS);
      numbers().reset();

      playToLanding(game);

      expect(recordsAt("normal").played).toBe(0);
    });

    it("take nothing of a game played on a tuned feel", () => {
      const game = playingGame();
      numbers().tune("shake", 0.2);

      playToLanding(game);

      expect(recordsAt("normal").played).toBe(0);
    });

    it("take nothing of a game begun on tuned numbers, though they are put back before its first move", async () => {
      const game = drawnGame();
      numbers().tune("enterY", 9);
      await game.newGame();
      numbers().reset();
      tickFor(game, STEP_MS, PRESSING);

      playToLanding(game);

      expect(recordsAt("normal").played).toBe(0);
    });

    it("take a game that numbers were tuned in only while it stood still", () => {
      const game = playingGame();
      game.pause();
      numbers().tune("slideSpeed", 7);
      tickFor(game, STEP_MS);
      game.resume();
      tickFor(game, STEP_MS);
      numbers().reset();
      tickFor(game, STEP_MS, PRESSING);

      playToLanding(game);

      expect(recordsAt("normal").played).toBe(1);
    });

    it("give the best at the speed the game is played at, or none", async () => {
      TestBed.inject(RecordsService).recordEnd("slow", 1240);
      const game = drawnGame();
      const atNormal = game.best();

      await game.changeSpeed("slow");

      expect([atNormal, game.best()]).toEqual([null, 1240]);
    });
  });

  describe("the numbers the debug menu tunes", () => {
    it("are the ones the game in play goes on by, at its speed", () => {
      TestBed.inject(SettingsService).update({ speed: "slow" });
      const game = playingGame();

      numbers().tune("pace", 2);
      tickFor(game, STEP_MS);

      expect(game.frame().field.tuning).toEqual(
        tuningAt("slow", { ...PINNED_TUNING, pace: 2 }),
      );
    });

    it("are taken by a paused game too, which shows by them", () => {
      const game = playingGame();
      game.pause();

      numbers().tune("staticMs", 100);
      tickFor(game, STEP_MS);

      expect(game.frame().field.tuning.staticMs).toBe(100);
    });

    it("are the ones a new game is laid out by", async () => {
      const game = drawnGame();
      numbers().tune("enterY", 9);

      await game.newGame();

      expect(game.frame().field.flock?.y).toBe(9);
    });

    it("time the card over an ended game, and a new best's sound", () => {
      const game = playingGame();
      playToLanding(game, SPARKING);
      game.takeSounds();
      numbers().tune("endCardMs", 50);
      numbers().tune("endBestMs", 50);

      tickFor(game, 50);

      expect({ card: game.resultOpen(), sounds: game.takeSounds() }).toEqual({
        card: true,
        sounds: ["best"],
      });
    });
  });

  describe("the card over an ended game", () => {
    it("opens once the end has had time to be seen", () => {
      const game = playingGame();
      playToLanding(game);
      tickFor(game, PINNED_FEEL.endCardMs - 1);
      const before = game.resultOpen();

      tickFor(game, 1);

      expect({ before, after: game.resultOpen() }).toEqual({
        before: false,
        after: true,
      });
    });

    it("stands still in its wait while a dialog is open, and waits out the rest once it closes", async () => {
      const { rerender } = await render(DialogComponent, {
        inputs: { open: false },
      });
      const game = playingGame();
      playToLanding(game);
      tickFor(game, PINNED_FEEL.endCardMs - 100);
      await rerender({ inputs: { open: true } });
      tickFor(game, 2 * PINNED_FEEL.endCardMs);
      const behindDialog = game.resultOpen();
      await rerender({ inputs: { open: false } });
      tickFor(game, 99);
      const before = game.resultOpen();

      tickFor(game, 1);

      expect({ behindDialog, before, after: game.resultOpen() }).toEqual({
        behindDialog: false,
        before: false,
        after: true,
      });
    });

    it("goes as another game begins", async () => {
      const game = playingGame();
      playToLanding(game, SPARKING);
      tickFor(game, PINNED_FEEL.endCardMs);

      await game.newGame();

      expect({
        open: game.resultOpen(),
        outcome: game.outcome(),
      }).toEqual({ open: false, outcome: "ready" });
    });

    it("keeps what it shows as another game begins, while it goes", async () => {
      const game = playingGame();
      playToLanding(game, SPARKING);
      const shown = game.lastEnd();

      await game.newGame();

      expect(game.lastEnd()).toBe(shown);
    });

    it("never opens over another game begun before it did", async () => {
      const game = playingGame();
      playToLanding(game);

      await game.newGame();
      tickFor(game, PINNED_FEEL.endCardMs);

      expect(game.resultOpen()).toBe(false);
    });

    it.each<RunCommand>(["go", "toggle"])(
      "starts no other game at the keys' %s, which its own button does",
      async (command) => {
        const game = playingGame();
        playToLanding(game);
        tickFor(game, PINNED_FEEL.endCardMs);

        game.command(command);
        await settled();

        expect({ outcome: game.outcome(), runs: game.runs() }).toEqual({
          outcome: "over",
          runs: 0,
        });
      },
    );

    it("shows the wave and the score, a new best where it beats the best at its speed", () => {
      const game = playingGame();

      playToLanding(game, SPARKING);

      const { wave, score } = game.frame().field;
      expect(game.lastEnd()).toEqual({ wave, score, newBest: true });
    });

    it("says none where the score beats none", () => {
      const game = playingGame();

      playToLanding(game);

      expect(game.lastEnd()).toMatchObject({ newBest: false });
    });

    it("says none of a game played on tuned numbers", () => {
      const game = playingGame();
      numbers().tune("slideSpeed", 7);

      playToLanding(game, SPARKING);

      expect(game.lastEnd()).toMatchObject({ newBest: false });
    });
  });

  describe("the shell's sounds", () => {
    it("are a start as the player's first move starts the game", () => {
      const game = drawnGame();
      tickFor(game, STEP_MS);
      const whileWaiting = game.takeSounds();

      tickFor(game, STEP_MS, PRESSING);

      expect({ whileWaiting, started: game.takeSounds() }).toEqual({
        whileWaiting: [],
        started: ["start"],
      });
    });

    it("are a pause, then a resume", () => {
      const game = playingGame();
      game.takeSounds();

      game.pause();
      game.resume();

      expect(game.takeSounds()).toEqual(["pause", "resume"]);
    });

    it("are a new best's a while after the end", () => {
      const game = playingGame();
      playToLanding(game, SPARKING);
      game.takeSounds();
      tickFor(game, PINNED_FEEL.endBestMs - 1);
      const before = game.takeSounds();

      tickFor(game, 1);

      expect({ before, after: game.takeSounds() }).toEqual({
        before: [],
        after: ["best"],
      });
    });

    it("are none of a new best's once another game begins", async () => {
      const game = playingGame();
      playToLanding(game, SPARKING);
      await game.newGame();
      game.takeSounds();

      tickFor(game, PINNED_FEEL.endBestMs);

      expect(game.takeSounds()).toEqual([]);
    });

    it("are nothing of an end that beat no best", () => {
      const game = playingGame();
      playToLanding(game);
      game.takeSounds();

      tickFor(game, PINNED_FEEL.endBestMs);

      expect(game.takeSounds()).toEqual([]);
    });

    it("are each taken once", () => {
      const game = playingGame();
      game.takeSounds();

      expect(game.takeSounds()).toEqual([]);
    });
  });
});
