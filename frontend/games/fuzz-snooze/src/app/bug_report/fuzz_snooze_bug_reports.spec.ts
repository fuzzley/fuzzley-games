import { TestBed } from "@angular/core/testing";
import { BUG_REPORT_SOURCE } from "@fz/game-ui/bug_report";
import {
  DEFAULT_SETTINGS,
  SettingsService,
} from "../settings/settings.service";
import {
  FuzzSnoozeBugReports,
  provideFuzzSnoozeBugReports,
} from "./fuzz_snooze_bug_reports";

/** Returns Fuzz Snooze's reports, over the game as a spec has left it. */
function reports(): FuzzSnoozeBugReports {
  return TestBed.inject(FuzzSnoozeBugReports);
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

  it("names the game in one line", () => {
    expect(reports().game()).toBe("Fuzz Snooze");
  });

  it("lists the settings as the settings word them", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().settings()).toEqual(["Play sounds: Off"]);
  });

  it("takes the settings as they stand", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    expect(reports().capture()).toEqual({
      summary: "Empty sky",
      value: { settings: { sound: false } },
    });
  });

  it("takes on a report's settings", async () => {
    const taken = await reports().load({ settings: { sound: false } });

    expect({
      taken,
      settings: TestBed.inject(SettingsService).settings(),
    }).toEqual({
      taken: true,
      settings: { ...DEFAULT_SETTINGS, sound: false },
    });
  });

  it("takes nothing from a report that doesn't fit this build", async () => {
    await expect(
      reports().load({ settings: { sound: "off" } }),
    ).rejects.toThrow(
      "The game state's settings.sound doesn't fit this build.",
    );
    expect(TestBed.inject(SettingsService).settings()).toEqual(
      DEFAULT_SETTINGS,
    );
  });
});
