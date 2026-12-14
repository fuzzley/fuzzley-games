import { isRecord, unknownKey } from "@fz/core/json";
import { isOneOf } from "@fz/core/records";
import type { Game } from "../../rules/game/game";
import { readReportedGame, untrustedPart } from "../../rules/run/reported_game";
import type { ReportedGame } from "../../rules/run/saved_game";
import { TOUCH_WAYS } from "../../view/input/touch";
import type { Settings } from "../settings/settings.service";

/** Holds Fuzz Dump's state in a bug report: the settings, and the game in play, over or under way. */
export interface FuzzDumpState {
  readonly settings: Settings;
  readonly game: ReportedGame;
}

/** Holds a bug report's state as read back: its settings, and its game as the rules play it. */
export interface LoadedFuzzDumpState {
  readonly settings: Settings;
  readonly game: Game;
}

const STATE_KEYS: Readonly<Record<keyof FuzzDumpState, true>> = {
  settings: true,
  game: true,
};

const SETTINGS_KEYS: Readonly<Record<keyof Settings, true>> = {
  sound: true,
  lessMotion: true,
  relaxed: true,
  touch: true,
  flickToDrop: true,
};

/**
 * Returns a state from a bug report as read back.
 *
 * @throws Error naming the first part that doesn't fit this build.
 */
export function readFuzzDumpState(value: unknown): LoadedFuzzDumpState {
  if (!isRecord(value)) {
    throw new Error("The game state doesn't fit this build.");
  }
  const extra = unknownKey(value, STATE_KEYS);
  if (extra !== null) throw untrustedPart(extra);
  return {
    settings: readSettings(value["settings"]),
    game: readReportedGame(value["game"]),
  };
}

/** Returns a report's settings, each as the settings offer it. */
function readSettings(value: unknown): Settings {
  if (!isRecord(value)) throw untrustedPart("settings");
  const extra = unknownKey(value, SETTINGS_KEYS);
  if (extra !== null) throw untrustedPart(`settings.${extra}`);
  const { sound, lessMotion, relaxed, touch, flickToDrop } = value;
  if (typeof sound !== "boolean") throw untrustedPart("settings.sound");
  if (lessMotion !== null && typeof lessMotion !== "boolean") {
    throw untrustedPart("settings.lessMotion");
  }
  if (typeof relaxed !== "boolean") throw untrustedPart("settings.relaxed");
  if (!isOneOf(touch, TOUCH_WAYS)) throw untrustedPart("settings.touch");
  if (typeof flickToDrop !== "boolean") {
    throw untrustedPart("settings.flickToDrop");
  }
  return { sound, lessMotion, relaxed, touch, flickToDrop };
}
