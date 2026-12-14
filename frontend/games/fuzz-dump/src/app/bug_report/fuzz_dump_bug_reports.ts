import { Injectable, type Provider, inject } from "@angular/core";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
} from "@fz/game-ui/bug_report";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { TOUCH_NAMES } from "../settings/touch_names";
import { type FuzzDumpState, readFuzzDumpState } from "./fuzz_dump_state";

/** Returns a setting that is on or off, as the report lists it. */
function onOrOff(name: string, on: boolean): string {
  return `${name}: ${on ? "On" : "Off"}`;
}

/**
 * Says what Fuzz Dump puts in a bug report, and takes one back: for now, the
 * settings.
 */
@Injectable({ providedIn: "root" })
export class FuzzDumpBugReports implements BugReportSource {
  private readonly store = inject(SettingsService);
  private readonly play = inject(GameService);

  readonly title = "Fuzz Dump";
  readonly tag = "fd1";

  /** Returns the game in one line: its name, as nothing else is in play yet. */
  game(): string {
    return this.title;
  }

  /**
   * Returns each setting, named as Settings names it, Less motion saying
   * where it follows the device's setting: "Play sounds: On".
   */
  settings(): readonly string[] {
    const { sound, lessMotion, relaxed, touch, flickToDrop } =
      this.store.settings();
    const motion = onOrOff("Less motion", this.store.lessMotion());
    return [
      onOrOff("Play sounds", sound),
      lessMotion === null ? `${motion} (device setting)` : motion,
      onOrOff("Relaxed", relaxed),
      `Touch: ${TOUCH_NAMES[touch]}`,
      onOrOff("Flick to drop", flickToDrop),
    ];
  }

  /** Takes the settings as they stand. */
  capture(): ReportState {
    const state: FuzzDumpState = { settings: this.store.settings() };
    return { summary: "Empty tray", value: state };
  }

  /**
   * Takes on a report's settings, and resolves to whether it did: Relaxed
   * turns on during a game only once the player says yes to its question,
   * and where they cancel, nothing is taken.
   *
   * @throws Error naming the first part of the state that doesn't fit this
   *   build, before taking anything.
   */
  async load(value: unknown): Promise<boolean> {
    const { relaxed, ...settings } = readFuzzDumpState(value).settings;
    if (!(await this.store.setRelaxed(relaxed, this.play.inProgress()))) {
      return false;
    }
    this.store.update(settings);
    return true;
  }
}

/**
 * Returns the provider that has Fuzz Dump take bug reports, which the
 * settings drawer then offers.
 */
export function provideFuzzDumpBugReports(): Provider {
  return { provide: BUG_REPORT_SOURCE, useExisting: FuzzDumpBugReports };
}
