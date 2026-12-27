import { Injectable } from "@angular/core";
import { booleanOr } from "@fz/core/json";
import { isKeyOf, isOneOf } from "@fz/core/records";
import { type StoredAt, type StoredFields, storedSignal } from "@fz/ui/storage";
import {
  DEFAULT_TOUCH,
  DRAG_SPEEDS,
  TOUCH_WAYS,
  type TouchSettings,
} from "../../view/input/touch";

/** Where the settings are kept, and the shape they are kept in. */
export const SETTINGS: StoredAt = { key: "fuzz-snooze-settings", version: 1 };

/** Says how the player plays, and steers by touch and sparks. */
export interface Settings extends TouchSettings {
  /** Whether the game plays its sounds. */
  readonly sound: boolean;
}

/** The settings a player starts with. */
export const DEFAULT_SETTINGS: Settings = { sound: true, ...DEFAULT_TOUCH };

/** Holds and keeps the player's settings. */
@Injectable({ providedIn: "root" })
export class SettingsService {
  private readonly state = storedSignal({ ...SETTINGS, read: settingsFrom });

  /** The settings in use. */
  readonly settings = this.state.asReadonly();

  /** Changes some of the settings, and keeps them. */
  update(change: Partial<Settings>): void {
    this.state.update((settings) => ({ ...settings, ...change }));
  }
}

/**
 * Returns the settings stored, with the default for each that makes no sense
 * or is missing, as from an entry kept before the setting was offered.
 */
function settingsFrom(saved: StoredFields | null): Settings {
  if (!saved) return DEFAULT_SETTINGS;
  const { sound, way, dragSpeed, alwaysSpark } = saved;
  return {
    sound: booleanOr(sound, DEFAULT_SETTINGS.sound),
    way: isOneOf(way, TOUCH_WAYS) ? way : DEFAULT_SETTINGS.way,
    dragSpeed: isKeyOf(dragSpeed, DRAG_SPEEDS)
      ? dragSpeed
      : DEFAULT_SETTINGS.dragSpeed,
    alwaysSpark: booleanOr(alwaysSpark, DEFAULT_SETTINGS.alwaysSpark),
  };
}
