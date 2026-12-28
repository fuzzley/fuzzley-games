import { Injectable, computed, inject } from "@angular/core";
import { booleanOr } from "@fz/core/json";
import { isKeyOf, isOneOf } from "@fz/core/records";
import { lessMotionOf } from "@fz/game-ui/motion";
import { GameViewportService } from "@fz/game-ui/viewport";
import { type StoredAt, type StoredFields, storedSignal } from "@fz/ui/storage";
import { type Speed, isSpeed } from "../../rules/speed";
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
  /** The speed a new game is played at. */
  readonly speed: Speed;
  /** Whether Less motion is on, or null until the player sets it, while it follows the device. */
  readonly lessMotion: boolean | null;
}

/** The settings a player starts with. */
export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  speed: "normal",
  lessMotion: null,
  ...DEFAULT_TOUCH,
};

/** Holds and keeps the player's settings. */
@Injectable({ providedIn: "root" })
export class SettingsService {
  private readonly viewport = inject(GameViewportService);
  private readonly state = storedSignal({ ...SETTINGS, read: settingsFrom });

  /** The settings in use. */
  readonly settings = this.state.asReadonly();

  /**
   * Whether Less motion is on: as the player set it, or, until they do,
   * where the device asks for less motion.
   */
  readonly lessMotion = computed(() =>
    lessMotionOf(this.state().lessMotion, this.viewport.allowsMotion()),
  );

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
  const { sound, speed, lessMotion, way, dragSpeed, alwaysSpark } = saved;
  return {
    sound: booleanOr(sound, DEFAULT_SETTINGS.sound),
    speed: isSpeed(speed) ? speed : DEFAULT_SETTINGS.speed,
    lessMotion: typeof lessMotion === "boolean" ? lessMotion : null,
    way: isOneOf(way, TOUCH_WAYS) ? way : DEFAULT_SETTINGS.way,
    dragSpeed: isKeyOf(dragSpeed, DRAG_SPEEDS)
      ? dragSpeed
      : DEFAULT_SETTINGS.dragSpeed,
    alwaysSpark: booleanOr(alwaysSpark, DEFAULT_SETTINGS.alwaysSpark),
  };
}
