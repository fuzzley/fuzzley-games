import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { layOut } from "../../rules/field/field";
import { reportedGameOf } from "../../rules/run/reported_game";
import { createRun } from "../../rules/run/run";
import { STEP_MS } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { STILL } from "../../rules/you/steer";
import { playToLanding, startPlay } from "../../testing/start_play";
import { GameService } from "../play/game.service";
import {
  DEFAULT_SETTINGS,
  type Settings,
  SettingsService,
} from "../settings/settings.service";
import { RecordsService } from "../stats/records.service";
import {
  FuzzSnoozeBugReports,
  provideFuzzSnoozeBugReports,
} from "./fuzz_snooze_bug_reports";

/** Settings a report may hold, each changed from where a player starts. */
const REPORTED: Settings = {
  sound: false,
  speed: "slow",
  lessMotion: true,
  way: "buttons",
  dragSpeed: "fast",
  alwaysSpark: true,
};

/** Returns a state as a report carries it, written out as JSON and read back. */
function throughReport(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** Returns a report's state: the settings given, and a new game at Slow. */
function reportOf(settings: Settings): unknown {
  const run = createRun({ tuned: false, reported: false });
  const field = layOut(1, "slow", PINNED_TUNING);
  return throughReport({ settings, game: reportedGameOf(run, field) });
}

/** Returns Fuzz Snooze's reports, over the game as a spec has left it. */
function reports(): FuzzSnoozeBugReports {
  return TestBed.inject(FuzzSnoozeBugReports);
}

/** Returns the settings in use. */
function settings(): Settings {
  return TestBed.inject(SettingsService).settings();
}

/** Moves a game on by a number of steps, its player sliding all along. */
function playSteps(game: GameService, steps: number): void {
  for (let step = 0; step < steps; step++) {
    game.tick(STEP_MS, { ...STILL, way: 1 }, () => undefined);
  }
}

/** Returns the game under way, its player having started it. */
function gameUnderWay(): GameService {
  const game = TestBed.inject(GameService);
  startPlay(game);
  return game;
}

describe("FuzzSnoozeBugReports", () => {
  it("files reports as Fuzz Snooze's, under its tag", () => {
    expect({ title: reports().title, tag: reports().tag }).toEqual({
      title: "Fuzz Snooze",
      tag: "fz1",
    });
  });

  it("is the game's source of reports where it is provided", () => {
    TestBed.configureTestingModule({
      providers: [provideFuzzSnoozeBugReports()],
    });

    expect(TestBed.inject(BUG_REPORT_SOURCE)).toBe(reports());
  });

  it("names the game in one line, with its wave", () => {
    expect(reports().game()).toBe("Fuzz Snooze · Wave 1");
  });

  describe("the settings it lists", () => {
    it("are a new player's, Less motion following the device", () => {
      installFakeViewport(390, 844).setReducedMotion(true);

      expect(reports().settings()).toEqual([
        "Play sounds: On",
        "Speed: Normal",
        "Touch controls: Drag",
        "Always spark: Off",
        "Drag speed: Normal",
        "Less motion: On (device setting)",
      ]);
    });

    it("are each as the player set it", () => {
      TestBed.inject(SettingsService).update(REPORTED);

      expect(reports().settings()).toEqual([
        "Play sounds: Off",
        "Speed: Slow",
        "Touch controls: Buttons",
        "Always spark: On",
        "Drag speed: Fast",
        "Less motion: On",
      ]);
    });
  });

  it("takes the settings and the game as they stand", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().capture()).toEqual({
      summary: "Wave 1 · Score 0 · Normal · Not started",
      value: {
        settings: { ...DEFAULT_SETTINGS, sound: false },
        game: TestBed.inject(GameService).reported(),
      },
    });
  });

  it.each<[string, () => void]>([
    ["Not started", () => undefined],
    ["In play", () => gameUnderWay()],
    [
      "Paused",
      () => {
        gameUnderWay().pause();
      },
    ],
    [
      "Game over",
      () => {
        playToLanding(gameUnderWay());
      },
    ],
  ])("ends the summary with %s where the game stands so", (word, stand) => {
    stand();

    expect(reports().capture().summary.split(" · ").at(-1)).toBe(word);
  });

  describe("loading a report", () => {
    it("puts a report made in play back on the board, paused, as the game was then", async () => {
      const game = gameUnderWay();
      playSteps(game, 90);
      const state = throughReport(reports().capture().value);
      const { score, wave, steps, you } = game.frame().field;
      const then = { score, wave, steps, x: you.x };
      playSteps(game, 60);
      const loading = reports().load(state);

      TestBed.inject(ConfirmService).accept();

      const taken = await loading;
      const { field } = game.frame();
      expect({ taken, outcome: game.outcome() }).toEqual({
        taken: true,
        outcome: "paused",
      });
      expect({
        score: field.score,
        wave: field.wave,
        steps: field.steps,
        x: field.you.x,
      }).toEqual(then);
    });

    it("keeps its game out of the records", async () => {
      await reports().load(reportOf(REPORTED));
      const game = TestBed.inject(GameService);
      game.resume();

      playToLanding(game, { ...STILL, sparks: true });

      expect({
        ended: game.ended(),
        slow: TestBed.inject(RecordsService).records().slow,
      }).toEqual({ ended: true, slow: { best: 0, played: 0 } });
    });

    it("takes on its settings", async () => {
      const taken = await reports().load(reportOf(REPORTED));

      expect({ taken, settings: settings() }).toEqual({
        taken: true,
        settings: REPORTED,
      });
    });

    it("asks before the game under way is lost", () => {
      gameUnderWay();

      void reports().load(reportOf(REPORTED));

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Load this game?",
      });
    });

    it("takes nothing where the player cancels", async () => {
      const game = gameUnderWay();
      const { field } = game.frame();
      const loading = reports().load(reportOf(REPORTED));

      TestBed.inject(ConfirmService).cancel();

      expect({ taken: await loading, settings: settings() }).toEqual({
        taken: false,
        settings: DEFAULT_SETTINGS,
      });
      expect(game.frame().field).toBe(field);
    });

    it.each<[string, unknown, string]>([
      ["a setting", { settings: { ...REPORTED, way: "tilt" } }, "settings.way"],
      ["the game", { game: { tuned: false, field: 7 } }, "game.field"],
    ])(
      "takes nothing from a report where %s doesn't fit this build, naming the part, and asks nothing",
      async (_, change, part) => {
        const game = gameUnderWay();
        const { field } = game.frame();

        await expect(
          reports().load({
            ...(reportOf(REPORTED) as object),
            ...(change as object),
          }),
        ).rejects.toThrow(`The game state's ${part} doesn't fit this build.`);

        expect({
          settings: settings(),
          asked: TestBed.inject(ConfirmService).isOpen(),
        }).toEqual({ settings: DEFAULT_SETTINGS, asked: false });
        expect(game.frame().field).toBe(field);
      },
    );
  });
});
