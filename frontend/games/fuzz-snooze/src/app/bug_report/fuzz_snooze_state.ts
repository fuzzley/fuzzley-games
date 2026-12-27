import { isRecord, unknownKey } from "@fz/core/json";
import type { Settings } from "../settings/settings.service";

/** The settings a report holds: for now, the sound alone. */
type ReportedSettings = Pick<Settings, "sound">;

/** Holds Fuzz Snooze's state in a bug report: for now, some of the settings. */
export interface FuzzSnoozeState {
  readonly settings: ReportedSettings;
}

const STATE_KEYS: Readonly<Record<keyof FuzzSnoozeState, true>> = {
  settings: true,
};

const SETTINGS_KEYS: Readonly<Record<keyof ReportedSettings, true>> = {
  sound: true,
};

/**
 * Returns a state from a bug report as read back.
 *
 * @throws Error naming the first part that doesn't fit this build.
 */
export function readFuzzSnoozeState(value: unknown): FuzzSnoozeState {
  if (!isRecord(value)) {
    throw new Error("The game state doesn't fit this build.");
  }
  const extra = unknownKey(value, STATE_KEYS);
  if (extra !== null) throw untrustedPart(extra);
  return { settings: readSettings(value["settings"]) };
}

/** Returns a report's settings, each as the settings offer it. */
function readSettings(value: unknown): ReportedSettings {
  if (!isRecord(value)) throw untrustedPart("settings");
  const extra = unknownKey(value, SETTINGS_KEYS);
  if (extra !== null) throw untrustedPart(`settings.${extra}`);
  const { sound } = value;
  if (typeof sound !== "boolean") throw untrustedPart("settings.sound");
  return { sound };
}

/** Returns the error for a part of a reported state that doesn't fit this build. */
function untrustedPart(part: string): Error {
  return new Error(`The game state's ${part} doesn't fit this build.`);
}
