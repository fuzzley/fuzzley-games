import { Injectable, type Provider, inject } from "@angular/core";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
} from "@fz/game-ui/bug_report";
import { SettingsService } from "../settings/settings.service";
import { type FuzzSnoozeState, readFuzzSnoozeState } from "./fuzz_snooze_state";

/**
 * Says what Fuzz Snooze puts in a bug report, and takes one back: for now, the
 * sound's setting.
 */
@Injectable({ providedIn: "root" })
export class FuzzSnoozeBugReports implements BugReportSource {
  private readonly store = inject(SettingsService);

  readonly title = "Fuzz Snooze";
  readonly tag = "fz1";

  /** Returns the game in one line: its name, as nothing else is in play yet. */
  game(): string {
    return this.title;
  }

  /** Returns the settings a report holds as the drawer words them: "Play sounds: On". */
  settings(): readonly string[] {
    return [`Play sounds: ${this.store.settings().sound ? "On" : "Off"}`];
  }

  /** Takes the settings a report holds, as they stand. */
  capture(): ReportState {
    const { sound } = this.store.settings();
    const state: FuzzSnoozeState = { settings: { sound } };
    return { summary: "Empty sky", value: state };
  }

  /**
   * Takes on a report's settings; resolves to true, as nothing in play can
   * be lost yet.
   *
   * @throws Error naming the first part of the state that doesn't fit this
   *   build, before taking anything.
   */
  async load(value: unknown): Promise<boolean> {
    this.store.update(readFuzzSnoozeState(value).settings);
    return Promise.resolve(true);
  }
}

/**
 * Returns the provider that has Fuzz Snooze take bug reports, which the
 * settings drawer then offers.
 */
export function provideFuzzSnoozeBugReports(): Provider {
  return { provide: BUG_REPORT_SOURCE, useExisting: FuzzSnoozeBugReports };
}
