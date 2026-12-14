import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import {
  DEFAULT_SETTINGS,
  SettingsService,
} from "../settings/settings.service";
import {
  FuzzDumpBugReports,
  provideFuzzDumpBugReports,
} from "./fuzz_dump_bug_reports";

/** Returns Fuzz Dump's reports, over the game as a spec has left it. */
function reports(): FuzzDumpBugReports {
  return TestBed.inject(FuzzDumpBugReports);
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

  it("lists the settings as the settings word them", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().settings()).toEqual(["Sound: Off"]);
  });

  it("takes the settings as they stand", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().capture()).toEqual({
      summary: "Empty tray",
      value: { settings: { ...DEFAULT_SETTINGS, sound: false } },
    });
  });

  it("takes on a report's settings", async () => {
    const reported = { ...DEFAULT_SETTINGS, sound: false, relaxed: true };

    const taken = await reports().load({ settings: reported });

    expect({
      taken,
      settings: TestBed.inject(SettingsService).settings(),
    }).toEqual({ taken: true, settings: reported });
  });

  it("takes nothing from a report that doesn't fit this build", () => {
    expect(() =>
      reports().load({ settings: { ...DEFAULT_SETTINGS, sound: "off" } }),
    ).toThrow("The game state's settings.sound doesn't fit this build.");
    expect(TestBed.inject(SettingsService).settings()).toEqual(
      DEFAULT_SETTINGS,
    );
  });
});
