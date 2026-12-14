import { Injectable, type Provider, inject } from "@angular/core";
import { count, formatPoints } from "@fz/core/format";
import type { RunStage } from "@fz/core/run";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
} from "@fz/game-ui/bug_report";
import type { Game } from "../../rules/game/game";
import { GAME_OVER } from "../../rules/run/describe";
import { reportedGameOf } from "../../rules/run/saved_game";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { TOUCH_NAMES } from "../settings/touch_names";
import { type FuzzDumpState, readFuzzDumpState } from "./fuzz_dump_state";

/** Returns a setting that is on or off, as the report lists it. */
function onOrOff(name: string, on: boolean): string {
  return `${name}: ${on ? "On" : "Off"}`;
}

/**
 * Returns where a game stands, as a report's summary ends: not started,
 * in play, paused, or over, in the words the announcer says it ends with.
 */
function standing(outcome: RunStage): string {
  switch (outcome) {
    case "ready":
      return "Not started";
    case "playing":
      return "In play";
    case "paused":
      return "Paused";
    case "over":
      return GAME_OVER;
    default:
      // Cleared and won, which this game never reaches, by the stage's name.
      return outcome;
  }
}

/** Returns a game in one line for people: "Level 9 · Score 12,400 · 86 rows · Paused". */
function summaryOf(game: Game, outcome: RunStage): string {
  return [
    `Level ${String(game.level)}`,
    `Score ${formatPoints(game.score)}`,
    count(game.rows, "row", "rows"),
    standing(outcome),
  ].join(" · ");
}

/**
 * Says what Fuzz Dump puts in a bug report, and takes one back: the
 * settings, and the game in play, over or under way.
 */
@Injectable({ providedIn: "root" })
export class FuzzDumpBugReports implements BugReportSource {
  private readonly store = inject(SettingsService);
  private readonly play = inject(GameService);

  readonly title = "Fuzz Dump";
  readonly tag = "fd1";

  /** Returns the game in one line: its name and the level in play, "Fuzz Dump · Level 3". */
  game(): string {
    return `${this.title} · Level ${String(this.play.game().level)}`;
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

  /** Takes the settings and the game in play as they stand, the game copied. */
  capture(): ReportState {
    const game = this.play.game();
    const state: FuzzDumpState = {
      settings: this.store.settings(),
      game: reportedGameOf(game),
    };
    return { summary: summaryOf(game, this.play.outcome()), value: state };
  }

  /**
   * Puts a report's game in play, paused, or over under its card, as
   * `GameService.load()` does, asking first where a game is under way, then
   * takes on its settings, and resolves to whether it did. Where the player
   * cancels, nothing is taken. Relaxed is taken without its question, as
   * the player has said yes to losing the game it would have marked.
   *
   * A report with Relaxed off turns it off before its game is taken up,
   * as taking a game up hands it Relaxed as the setting stands, and on
   * would mark the report's game relaxed for good (C14). Where the player
   * then cancels, Relaxed goes back as it was.
   *
   * @throws Error naming the first part of the state that doesn't fit this
   *   build, such as `game.tray`, before asking or taking anything.
   */
  async load(value: unknown): Promise<boolean> {
    const { settings, game } = readFuzzDumpState(value);
    const { relaxed, ...others } = settings;
    const was = this.store.settings().relaxed;
    // Turning Relaxed off never asks, so it is taken at once, unawaited,
    // and the question to load comes up as load() is called.
    if (!relaxed) void this.store.setRelaxed(false, false);
    if (!(await this.play.load(game))) {
      if (!relaxed) await this.store.setRelaxed(was, false);
      return false;
    }
    await this.store.setRelaxed(relaxed, false);
    this.store.update(others);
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
