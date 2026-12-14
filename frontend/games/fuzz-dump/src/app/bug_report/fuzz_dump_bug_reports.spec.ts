import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { newGame } from "../../rules/game/game";
import { reportedGameOf } from "../../rules/run/saved_game";
import { COUNT_FROM, COUNT_STEP_MS } from "../play/countdown";
import { GameService } from "../play/game.service";
import {
  DEFAULT_SETTINGS,
  type Settings,
  SettingsService,
} from "../settings/settings.service";
import {
  FuzzDumpBugReports,
  provideFuzzDumpBugReports,
} from "./fuzz_dump_bug_reports";

/** Settings a report may hold, each changed from where a player starts, Relaxed among them. */
const REPORTED: Settings = {
  sound: false,
  lessMotion: true,
  relaxed: true,
  touch: "buttons",
  flickToDrop: false,
};

/** How long a frame of the board takes, as a spec plays one. */
const FRAME_MS = 16;

/** Frames enough to count a paused game back into play and play on a little. */
const PAST_COUNT = Math.ceil((COUNT_FROM * COUNT_STEP_MS) / FRAME_MS) + 10;

/** A report's state: the settings given, and a new game, its first clump in play. */
function reportOf(settings: Settings): unknown {
  return { settings, game: reportedGameOf(newGame(1)) };
}

/** Returns a state as a report carries it, written out as JSON and read back. */
function throughReport(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** Returns Fuzz Dump's reports, over the game as a spec has left it. */
function reports(): FuzzDumpBugReports {
  return TestBed.inject(FuzzDumpBugReports);
}

/** Returns the settings in use. */
function settings(): Settings {
  return TestBed.inject(SettingsService).settings();
}

/** Puts a game in play, its board drawn, so one is under way as the report loads, and plays it for so many frames. */
function gameUnderWay(frames = 0): GameService {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  game.command("go");
  for (let frame = 0; frame < frames; frame++) {
    game.tick(FRAME_MS, () => undefined);
  }
  return game;
}

describe("FuzzDumpBugReports", () => {
  it("files reports as Fuzz Dump's, under its tag", () => {
    expect({ title: reports().title, tag: reports().tag }).toEqual({
      title: "Fuzz Dump",
      tag: "fd1",
    });
  });

  it("is the game's source of reports where it is provided", () => {
    TestBed.configureTestingModule({
      providers: [provideFuzzDumpBugReports()],
    });

    expect(TestBed.inject(BUG_REPORT_SOURCE)).toBe(reports());
  });

  it("names the game in one line, with its level", () => {
    expect(reports().game()).toBe("Fuzz Dump · Level 1");
  });

  describe("the settings it lists", () => {
    it("are a new player's, Less motion following the device", () => {
      installFakeViewport(390, 844).setReducedMotion(true);

      expect(reports().settings()).toEqual([
        "Play sounds: On",
        "Less motion: On (device setting)",
        "Relaxed: Off",
        "Touch: Swipe",
        "Flick to drop: On",
      ]);
    });

    it("are each as the player set it", async () => {
      const store = TestBed.inject(SettingsService);
      store.update({
        sound: false,
        lessMotion: false,
        touch: "tap",
        flickToDrop: false,
      });
      await store.setRelaxed(true, false);

      expect(reports().settings()).toEqual([
        "Play sounds: Off",
        "Less motion: Off",
        "Relaxed: On",
        "Touch: Tap a column",
        "Flick to drop: Off",
      ]);
    });
  });

  it("takes the settings and the game as they stand", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().capture()).toEqual({
      summary: "Level 1 · Score 0 · 0 rows · Not started",
      value: {
        settings: { ...DEFAULT_SETTINGS, sound: false },
        game: reportedGameOf(TestBed.inject(GameService).game()),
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
  ])("ends the summary with %s where the game stands so", (word, stand) => {
    stand();

    expect(reports().capture().summary.split(" · ").at(-1)).toBe(word);
  });

  it("sums up a game that is over as over", async () => {
    const over = newGame(1);
    over.over = true;
    over.score = 12_400;
    over.rows = 86;
    over.level = 9;
    await TestBed.inject(GameService).load(over, false);

    expect(reports().capture().summary).toBe(
      "Level 9 · Score 12,400 · 86 rows · Game over",
    );
  });

  describe("loading a report", () => {
    it("puts a report made mid-game back in play, paused, as the game was then", async () => {
      const game = gameUnderWay(90);
      const state = throughReport(reports().capture().value);
      const then = reportedGameOf(game.game());
      gameUnderWay(60);
      const loading = reports().load(state);

      TestBed.inject(ConfirmService).accept();

      expect({
        taken: await loading,
        outcome: game.outcome(),
        game: reportedGameOf(game.game()),
      }).toEqual({ taken: true, outcome: "paused", game: then });
    });

    it("puts a game that was over back as over, under its card", async () => {
      const taken = await reports().load(
        throughReport({
          settings: REPORTED,
          game: { ...reportedGameOf(newGame(1)), over: true },
        }),
      );
      const game = TestBed.inject(GameService);

      expect({
        taken,
        outcome: game.outcome(),
        card: game.resultOpen(),
      }).toEqual({ taken: true, outcome: "over", card: true });
    });

    it("leaves a game that wasn't relaxed unmarked where the player's Relaxed was on", async () => {
      await TestBed.inject(SettingsService).setRelaxed(true, false);
      const game = gameUnderWay(30);
      const loading = reports().load(reportOf({ ...REPORTED, relaxed: false }));
      TestBed.inject(ConfirmService).accept();
      await loading;

      gameUnderWay(PAST_COUNT);

      expect({
        outcome: game.outcome(),
        relaxed: game.game().relaxed,
      }).toEqual({ outcome: "playing", relaxed: false });
    });

    it("takes on its settings, Relaxed among them, with no game under way", async () => {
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

    it("takes on its settings during a game once the player says yes, Relaxed with no question of its own", async () => {
      gameUnderWay();
      const loading = reports().load(reportOf(REPORTED));

      TestBed.inject(ConfirmService).accept();

      expect({
        taken: await loading,
        settings: settings(),
        asked: TestBed.inject(ConfirmService).isOpen(),
      }).toEqual({ taken: true, settings: REPORTED, asked: false });
    });

    it("takes nothing during a game where the player cancels", async () => {
      const game = gameUnderWay(30);
      const before = reportedGameOf(game.game());
      const loading = reports().load(reportOf(REPORTED));

      TestBed.inject(ConfirmService).cancel();

      expect({
        taken: await loading,
        settings: settings(),
        game: reportedGameOf(game.game()),
      }).toEqual({ taken: false, settings: DEFAULT_SETTINGS, game: before });
    });

    it("leaves Relaxed as it stands while the player is asked", async () => {
      await TestBed.inject(SettingsService).setRelaxed(true, false);
      gameUnderWay(30);

      void reports().load(reportOf({ ...REPORTED, relaxed: false }));

      expect({
        asked: TestBed.inject(ConfirmService).isOpen(),
        relaxed: settings().relaxed,
      }).toEqual({ asked: true, relaxed: true });
    });

    it("leaves Relaxed on where the player cancels a report with it off", async () => {
      await TestBed.inject(SettingsService).setRelaxed(true, false);
      gameUnderWay(30);
      const loading = reports().load(reportOf({ ...REPORTED, relaxed: false }));

      TestBed.inject(ConfirmService).cancel();

      expect({ taken: await loading, settings: settings() }).toEqual({
        taken: false,
        settings: { ...DEFAULT_SETTINGS, relaxed: true },
      });
    });

    it.each<[string, unknown, string]>([
      [
        "a setting",
        {
          settings: { ...REPORTED, sound: "off" },
          game: reportedGameOf(newGame(1)),
        },
        "settings.sound",
      ],
      [
        "a part of the game",
        {
          settings: REPORTED,
          game: { ...reportedGameOf(newGame(1)), score: -5 },
        },
        "game.score",
      ],
    ])(
      "takes nothing from a report with %s that doesn't fit this build, naming it",
      async (_, value, part) => {
        const game = gameUnderWay(30);
        const before = reportedGameOf(game.game());

        await expect(reports().load(value)).rejects.toThrow(
          `The game state's ${part} doesn't fit this build.`,
        );
        expect({
          settings: settings(),
          game: reportedGameOf(game.game()),
          asked: TestBed.inject(ConfirmService).isOpen(),
        }).toEqual({ settings: DEFAULT_SETTINGS, game: before, asked: false });
      },
    );
  });
});
