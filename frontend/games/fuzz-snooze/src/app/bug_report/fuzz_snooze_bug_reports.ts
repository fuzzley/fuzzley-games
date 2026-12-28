import { Injectable, type Provider, inject } from "@angular/core";
import { formatPoints } from "@fz/core/format";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
  lessMotionLine,
  onOrOff,
} from "@fz/game-ui/bug_report";
import type { FieldView } from "../../rules/field/field";
import { GAME_OVER } from "../../rules/run/describe";
import type { Stage } from "../../rules/run/run";
import { SPEED_INFO } from "../../rules/speed";
import { TuningService } from "../debug/tuning.service";
import { GameService } from "../play/game.service";
import { DRAG_SPEED_NAMES, TOUCH_NAMES } from "../settings/choices";
import { SettingsService } from "../settings/settings.service";
import { type FuzzSnoozeState, readFuzzSnoozeState } from "./fuzz_snooze_state";

/** Where a game stands, as a report's summary ends. */
const STANDING: Readonly<Record<Stage, string>> = {
  ready: "Not started",
  playing: "In play",
  paused: "Paused",
  over: GAME_OVER,
};

/** Returns a game in one line for people: "Wave 12 · Score 16,200 · Slow · Paused". */
function summaryOf({ wave, score, speed }: FieldView, stage: Stage): string {
  return [
    `Wave ${wave}`,
    `Score ${formatPoints(score)}`,
    SPEED_INFO[speed].name,
    STANDING[stage],
  ].join(" · ");
}

/**
 * Says what Fuzz Snooze puts in a bug report, and takes one back: the
 * settings, and the game on the board, wherever it stands.
 */
@Injectable({ providedIn: "root" })
export class FuzzSnoozeBugReports implements BugReportSource {
  private readonly store = inject(SettingsService);
  private readonly play = inject(GameService);
  private readonly tuning = inject(TuningService);

  readonly title = "Fuzz Snooze";
  readonly tag = "fz1";

  /** Returns the game in one line: its name and the wave in play, "Fuzz Snooze · Wave 4". */
  game(): string {
    return `${this.title} · Wave ${this.play.frame().field.wave}`;
  }

  /**
   * Returns each setting, named as Settings names it, Less motion saying
   * where it follows the device's setting: "Play sounds: On".
   */
  settings(): readonly string[] {
    const { sound, speed, way, alwaysSpark, dragSpeed, lessMotion } =
      this.store.settings();
    return [
      onOrOff("Play sounds", sound),
      `Speed: ${SPEED_INFO[speed].name}`,
      `Touch controls: ${TOUCH_NAMES[way]}`,
      onOrOff("Always spark", alwaysSpark),
      `Drag speed: ${DRAG_SPEED_NAMES[dragSpeed]}`,
      lessMotionLine(lessMotion, this.store.lessMotion()),
    ];
  }

  /** Takes the settings and the game on the board as they stand, the game copied. */
  capture(): ReportState {
    const state: FuzzSnoozeState = {
      settings: this.store.settings(),
      game: this.play.reported(),
    };
    return {
      summary: summaryOf(this.play.frame().field, this.play.outcome()),
      value: state,
    };
  }

  /**
   * Puts a report's game on the board, as `GameService.load()` does, asking
   * first where a game is under way, then takes on its settings, and
   * resolves to whether it did. Where the player cancels, nothing is taken.
   *
   * @throws Error naming the first part of the state that doesn't fit this
   *   build, such as `game.field.you.x`, before asking or taking anything.
   */
  async load(value: unknown): Promise<boolean> {
    const { settings, game } = readFuzzSnoozeState(value, this.tuning.rules());
    if (!(await this.play.load(game))) return false;
    this.store.update(settings);
    return true;
  }
}

/**
 * Returns the provider that has Fuzz Snooze take bug reports, which the
 * settings drawer then offers.
 */
export function provideFuzzSnoozeBugReports(): Provider {
  return { provide: BUG_REPORT_SOURCE, useExisting: FuzzSnoozeBugReports };
}
