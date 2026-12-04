import { Injectable, computed, inject } from "@angular/core";
import { booleanOr } from "@fz/core/json";
import { lessMotionOf } from "@fz/game-ui/motion";
import { GameViewportService } from "@fz/game-ui/viewport";
import { type StoredFields, storedSignal } from "@fz/ui/storage";

/** Where the settings are kept. Renaming it loses every player's. */
const SETTINGS_KEY = "house-of-loom-settings";

/** The shape the settings are kept in; a reader drops any other. */
const SETTINGS_VERSION = 1;

/** Says how the player plays. */
export interface Settings {
  /** Whether Less motion is on, or null until the player sets it, while it follows the system. */
  readonly lessMotion: boolean | null;
  /** Whether the stage plays its sounds. */
  readonly sound: boolean;
  /** Whether a tile shows its thing's styles while a visit is in play, as Hint asks. */
  readonly hints: boolean;
}

/** The settings a player starts with. */
const DEFAULT_SETTINGS: Settings = {
  lessMotion: null,
  sound: true,
  hints: false,
};

/** Holds and keeps the player's settings. */
@Injectable({ providedIn: "root" })
export class SettingsService {
  private readonly viewport = inject(GameViewportService);

  private readonly state = storedSignal({
    key: SETTINGS_KEY,
    version: SETTINGS_VERSION,
    read: settingsFrom,
  });

  /** The settings in use. */
  readonly settings = this.state.asReadonly();

  /** Whether Less motion is on: as the player set it, or, until they do, where the system asks for less motion. */
  readonly lessMotion = computed(() =>
    lessMotionOf(this.state().lessMotion, this.viewport.allowsMotion()),
  );

  /** Whether the player wants sound. */
  readonly sound = computed(() => this.state().sound);

  /** Whether the player asked Hint for each tile's styles while a visit is in play. */
  readonly hints = computed(() => this.state().hints);

  /** Changes some of the settings, and keeps them. */
  update(change: Partial<Settings>): void {
    this.state.update((settings) => ({ ...settings, ...change }));
  }
}

/** Returns the settings stored, each one that makes sense, else the default. */
function settingsFrom(saved: StoredFields | null): Settings {
  if (!saved) return DEFAULT_SETTINGS;
  const { lessMotion, sound, hints } = saved;
  return {
    lessMotion: typeof lessMotion === "boolean" ? lessMotion : null,
    sound: booleanOr(sound, DEFAULT_SETTINGS.sound),
    hints: booleanOr(hints, DEFAULT_SETTINGS.hints),
  };
}
