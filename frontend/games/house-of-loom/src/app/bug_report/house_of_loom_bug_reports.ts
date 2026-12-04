import { Injectable, type Provider, inject } from "@angular/core";
import {
  BUG_REPORT_SOURCE,
  type BugReportSource,
  type ReportState,
} from "@fz/game-ui/bug_report";
import { type ConfirmRequest, ConfirmService } from "@fz/ui/confirm";
import { gameBegun } from "../../rules/game/act";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import {
  REPORT_TAG,
  placeWords,
  readReportedGame,
  reportSummary,
  reportedGameOf,
} from "./reported_game";

/** What loading a reported game asks before it throws away the game in play. */
const LOAD_QUESTION: ConfirmRequest = {
  title: "Load this game?",
  message: "You'll lose the game you're playing.",
  confirmLabel: "Load",
  tone: "danger",
};

/** Returns a setting that is on or off, as the report lists it. */
function onOrOff(name: string, on: boolean): string {
  return `${name}: ${on ? "On" : "Off"}`;
}

/**
 * Says what Liana's House of Loom puts in a bug report, and puts a reported
 * game back: where the player is in a line, the settings it plays by, and
 * the game as storage keeps it, with its progress (`reported_game.ts`).
 */
@Injectable({ providedIn: "root" })
export class HouseOfLoomBugReports implements BugReportSource {
  private readonly play = inject(GameService);
  private readonly store = inject(SettingsService);
  private readonly confirm = inject(ConfirmService);

  readonly title = "Liana's House of Loom";

  readonly tag = REPORT_TAG;

  /** Describes where the player is: "Liana's House of Loom · Dressing room, Hats". */
  game(): string {
    return `${this.title} · ${placeWords(this.play.game().place)}`;
  }

  /**
   * Returns the settings the game plays by, named as Settings names them,
   * Less motion saying where it follows the device's setting, and Hint, on
   * the bar, which decides whether a tile shows its styles.
   */
  settings(): readonly string[] {
    const { lessMotion, sound, hints } = this.store.settings();
    const motion = onOrOff("Less motion", this.store.lessMotion());
    return [
      lessMotion === null ? `${motion} (device setting)` : motion,
      onOrOff("Play sounds", sound),
      onOrOff("Hint", hints),
    ];
  }

  /** Takes the game as it stands. */
  capture(): ReportState {
    const game = this.play.game();
    return { summary: reportSummary(game), value: reportedGameOf(game) };
  }

  /**
   * Takes up a reported game, once the state is read, asking first unless
   * the game in play is as a game begins, and resolves to whether it did.
   *
   * @throws Error where the state holds no game, before anything is asked.
   */
  async load(state: unknown): Promise<boolean> {
    const game = readReportedGame(state);
    if (!this.begun() && !(await this.confirm.ask(LOAD_QUESTION))) {
      return false;
    }
    this.play.takeUp(game);
    return true;
  }

  /**
   * Returns whether the game in play is as a game begins, with nothing to
   * lose: what a report carries of it as a new game's, and no look kept in
   * the album, which a report leaves out.
   *
   * It compares the two as JSON, so a game whose keys came in another order
   * is asked about, though it needn't be.
   */
  private begun(): boolean {
    const game = this.play.game();
    return (
      game.album.length === 0 &&
      JSON.stringify(reportedGameOf(game)) ===
        JSON.stringify(reportedGameOf(gameBegun(NEW_HOUSE)))
    );
  }
}

/**
 * Returns the provider that hands the bug reports Liana's House of Loom's
 * source, so the settings drawer offers Report a bug.
 */
export function provideHouseOfLoomBugReports(): Provider {
  return { provide: BUG_REPORT_SOURCE, useExisting: HouseOfLoomBugReports };
}
