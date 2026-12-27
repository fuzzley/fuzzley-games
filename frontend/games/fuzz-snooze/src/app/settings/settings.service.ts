import { Injectable } from "@angular/core";
import { booleanOr } from "@fz/core/json";
import { type StoredAt, type StoredFields, storedSignal } from "@fz/ui/storage";

/** Where the settings are kept, and the shape they are kept in. */
export const SETTINGS: StoredAt = { key: "fuzz-snooze-settings", version: 1 };

/** Says how the player plays. */
export interface Settings {
  /** Whether the game plays its sounds. */
  readonly sound: boolean;
}

/** The settings a player starts with. */
export const DEFAULT_SETTINGS: Settings = { sound: true };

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

/** Returns the settings stored, each one that makes sense, else the default. */
function settingsFrom(saved: StoredFields | null): Settings {
  return { sound: booleanOr(saved?.["sound"], DEFAULT_SETTINGS.sound) };
}
