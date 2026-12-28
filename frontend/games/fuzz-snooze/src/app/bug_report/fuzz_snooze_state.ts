import { trustedRecord, untrustedPart } from "@fz/core/json";
import { isKeyOf, isOneOf } from "@fz/core/records";
import {
  type ReportedGame,
  readReportedGame,
} from "../../rules/run/reported_game";
import type { KeptGame } from "../../rules/run/saved_game";
import { isSpeed } from "../../rules/speed";
import type { Tuning } from "../../rules/tuning";
import { DRAG_SPEEDS, TOUCH_WAYS } from "../../view/input/touch";
import type { Settings } from "../settings/settings.service";

/** Holds Fuzz Snooze's state in a bug report: the settings, and the game on the board, wherever it stands. */
export interface FuzzSnoozeState {
  readonly settings: Settings;
  readonly game: ReportedGame;
}

/** Holds a bug report's state as read back: its settings, and its game for `GameService.load()` to take up. */
export interface LoadedFuzzSnoozeState {
  readonly settings: Settings;
  readonly game: KeptGame;
}

const STATE_KEYS: Readonly<Record<keyof FuzzSnoozeState, true>> = {
  settings: true,
  game: true,
};

const SETTINGS_KEYS: Readonly<Record<keyof Settings, true>> = {
  sound: true,
  speed: true,
  lessMotion: true,
  way: true,
  dragSpeed: true,
  alwaysSpark: true,
};

/**
 * Returns a state from a bug report as read back, given the numbers for
 * Normal, which its game is played on by.
 *
 * @throws Error naming the first part that doesn't fit this build, by its
 *   path, such as `game.field.you.x`.
 */
export function readFuzzSnoozeState(
  value: unknown,
  normal: Tuning,
): LoadedFuzzSnoozeState {
  const { settings, game } = trustedRecord(value, STATE_KEYS);
  return {
    settings: readSettings(settings),
    game: readReportedGame(game, normal),
  };
}

/** Returns a report's settings, each as the settings offer it. */
function readSettings(value: unknown): Settings {
  const { sound, speed, lessMotion, way, dragSpeed, alwaysSpark } =
    trustedRecord(value, SETTINGS_KEYS, "settings");
  if (typeof sound !== "boolean") throw untrustedPart("settings.sound");
  if (!isSpeed(speed)) throw untrustedPart("settings.speed");
  if (lessMotion !== null && typeof lessMotion !== "boolean") {
    throw untrustedPart("settings.lessMotion");
  }
  if (!isOneOf(way, TOUCH_WAYS)) throw untrustedPart("settings.way");
  if (!isKeyOf(dragSpeed, DRAG_SPEEDS)) {
    throw untrustedPart("settings.dragSpeed");
  }
  if (typeof alwaysSpark !== "boolean") {
    throw untrustedPart("settings.alwaysSpark");
  }
  return { sound, speed, lessMotion, way, dragSpeed, alwaysSpark };
}
