import { isRecord, unknownKey } from "@fz/core/json";
import { isOneOf } from "@fz/core/records";
import { type Settings, TOUCH_WAYS } from "../settings/settings.service";

/** Holds Fuzz Dump's state in a bug report: for now, the settings. */
export interface FuzzDumpState {
  readonly settings: Settings;
}

const STATE_KEYS: Readonly<Record<keyof FuzzDumpState, true>> = {
  settings: true,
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
export function readFuzzDumpState(value: unknown): FuzzDumpState {
  if (!isRecord(value)) {
    throw new Error("The game state doesn't fit this build.");
  }
  const extra = unknownKey(value, STATE_KEYS);
  if (extra !== null) throw untrusted(extra);
  return { settings: readSettings(value["settings"]) };
}

/** Returns a report's settings, each as the settings offer it. */
function readSettings(value: unknown): Settings {
  if (!isRecord(value)) throw untrusted("settings");
  const extra = unknownKey(value, SETTINGS_KEYS);
  if (extra !== null) throw untrusted(`settings.${extra}`);
  const { sound, lessMotion, relaxed, touch, flickToDrop } = value;
  if (typeof sound !== "boolean") throw untrusted("settings.sound");
  if (lessMotion !== null && typeof lessMotion !== "boolean") {
    throw untrusted("settings.lessMotion");
  }
  if (typeof relaxed !== "boolean") throw untrusted("settings.relaxed");
  if (!isOneOf(touch, TOUCH_WAYS)) throw untrusted("settings.touch");
  if (typeof flickToDrop !== "boolean") {
    throw untrusted("settings.flickToDrop");
  }
  return { sound, lessMotion, relaxed, touch, flickToDrop };
}

/** Returns the error for a part of a reported state that doesn't fit this build. */
function untrusted(part: string): Error {
  return new Error(`The game state's ${part} doesn't fit this build.`);
}
