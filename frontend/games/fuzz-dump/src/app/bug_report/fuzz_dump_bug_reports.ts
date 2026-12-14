import { Injectable, type Provider, inject } from "@angular/core";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
} from "@fz/game-ui/bug_report";
import { SettingsService } from "../settings/settings.service";
import { type FuzzDumpState, readFuzzDumpState } from "./fuzz_dump_state";

/**
 * Says what Fuzz Dump puts in a bug report, and takes one back: for now, the
 * settings.
 */
@Injectable({ providedIn: "root" })
export class FuzzDumpBugReports implements BugReportSource {
  private readonly store = inject(SettingsService);

  readonly title = "Fuzz Dump";
  readonly tag = "fd1";

  /** Returns the game in one line: its name, as nothing else is in play yet. */
  game(): string {
    return this.title;
  }

  /** Returns each setting as the settings word it: "Sound: On". */
  settings(): readonly string[] {
    return [`Sound: ${this.store.settings().sound ? "On" : "Off"}`];
  }

  /** Takes the settings as they stand. */
  capture(): ReportState {
    const state: FuzzDumpState = { settings: this.store.settings() };
    return { summary: "Empty tray", value: state };
  }

  /**
   * Takes on a report's settings; resolves to true, as nothing in play can
   * be lost yet.
   *
   * @throws Error naming the first part of the state that doesn't fit this
   *   build, before taking anything.
   */
  load(value: unknown): Promise<boolean> {
    this.store.update(readFuzzDumpState(value).settings);
    return Promise.resolve(true);
  }
}

/**
 * Returns the provider that has Fuzz Dump take bug reports, which the
 * settings drawer then offers.
 */
export function provideFuzzDumpBugReports(): Provider {
  return { provide: BUG_REPORT_SOURCE, useExisting: FuzzDumpBugReports };
}
