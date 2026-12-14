import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { GameService } from "../play/game.service";
import {
  DEFAULT_SETTINGS,
  RELAXED_QUESTION,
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

/** Returns Fuzz Dump's reports, over the game as a spec has left it. */
function reports(): FuzzDumpBugReports {
  return TestBed.inject(FuzzDumpBugReports);
}

/** Returns the settings in use. */
function settings(): Settings {
  return TestBed.inject(SettingsService).settings();
}

/** Puts a game in play, its board drawn, so one is under way as the report loads. */
function gameUnderWay(): void {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  game.command("go");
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

  it("names the game in one line", () => {
    expect(reports().game()).toBe("Fuzz Dump");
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

  it("takes the settings as they stand", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().capture()).toEqual({
      summary: "Empty tray",
      value: { settings: { ...DEFAULT_SETTINGS, sound: false } },
    });
  });

  describe("loading a report", () => {
    it("takes on its settings, Relaxed among them, with no game under way", async () => {
      const taken = await reports().load({ settings: REPORTED });

      expect({ taken, settings: settings() }).toEqual({
        taken: true,
        settings: REPORTED,
      });
    });

    it("asks before Relaxed turns on during a game", () => {
      gameUnderWay();

      void reports().load({ settings: REPORTED });

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject(
        RELAXED_QUESTION,
      );
    });

    it("takes on its settings during a game once the player says yes", async () => {
      gameUnderWay();
      const loading = reports().load({ settings: REPORTED });

      TestBed.inject(ConfirmService).accept();

      expect({ taken: await loading, settings: settings() }).toEqual({
        taken: true,
        settings: REPORTED,
      });
    });

    it("takes nothing during a game where the player cancels", async () => {
      gameUnderWay();
      const loading = reports().load({ settings: REPORTED });

      TestBed.inject(ConfirmService).cancel();

      expect({ taken: await loading, settings: settings() }).toEqual({
        taken: false,
        settings: DEFAULT_SETTINGS,
      });
    });

    it("takes nothing from a report that doesn't fit this build", async () => {
      await expect(
        reports().load({ settings: { ...REPORTED, sound: "off" } }),
      ).rejects.toThrow(
        "The game state's settings.sound doesn't fit this build.",
      );
      expect(settings()).toEqual(DEFAULT_SETTINGS);
    });
  });
});
