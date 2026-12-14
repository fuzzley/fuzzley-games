import { Injectable, computed, inject } from "@angular/core";
import { booleanOr } from "@fz/core/json";
import { isOneOf } from "@fz/core/records";
import { lessMotionOf } from "@fz/game-ui/motion";
import { GameViewportService } from "@fz/game-ui/viewport";
import { type ConfirmRequest, ConfirmService } from "@fz/ui/confirm";
import { type StoredAt, type StoredFields, storedSignal } from "@fz/ui/storage";

/** Where the settings are kept, and the shape they are kept in. */
export const SETTINGS: StoredAt = { key: "fuzz-dump-settings", version: 1 };

/** Every way to play by touch: swipe, tap a column, or buttons. */
export const TOUCH_WAYS = [
  "swipe",
  "tap",
  "buttons",
] as const satisfies readonly string[];

/** A way to play by touch, such as "swipe". */
export type TouchWay = (typeof TOUCH_WAYS)[number];

/** Says how the player plays. */
export interface Settings {
  /** Whether the game plays its sounds. */
  readonly sound: boolean;
  /** Whether Less motion is on, or null until the player sets it, while it follows the device. */
  readonly lessMotion: boolean | null;
  /** Whether clumps never fall on their own, the score going to the relaxed best. */
  readonly relaxed: boolean;
  /** How the player plays by touch. */
  readonly touch: TouchWay;
  /** Whether a flick down drops the clump. */
  readonly flickToDrop: boolean;
}

/** The settings a player starts with. */
export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  lessMotion: null,
  relaxed: false,
  touch: "swipe",
  flickToDrop: true,
};

/**
 * A change to some of the settings, which leaves Relaxed alone: only
 * {@link SettingsService.setRelaxed} turns it on or off, asking first
 * during a game.
 */
export type SettingsChange = Partial<Omit<Settings, "relaxed">> & {
  readonly relaxed?: never;
};

/**
 * The question before Relaxed is turned on during a game, which stays a
 * relaxed game whatever the player turns after (C14).
 */
export const RELAXED_QUESTION: ConfirmRequest = {
  title: "Turn on Relaxed?",
  message: "This game will count toward your relaxed best, not your best.",
  confirmLabel: "Turn on",
};

/** Holds and keeps the player's settings. */
@Injectable({ providedIn: "root" })
export class SettingsService {
  private readonly viewport = inject(GameViewportService);
  private readonly confirm = inject(ConfirmService);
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

  /**
   * Changes some of the settings, and keeps them: any but Relaxed, which
   * {@link setRelaxed} alone turns on, asking first during a game.
   */
  update(change: SettingsChange): void {
    this.state.update((settings) => ({ ...settings, ...change }));
  }

  /**
   * Turns Relaxed on or off, and resolves to whether it did: on, during a
   * game, only once the player says yes to {@link RELAXED_QUESTION}.
   *
   * It changes the setting alone. This service can't see the game, so a
   * caller that turns Relaxed on during one marks that game's run relaxed
   * once this resolves to true, as C14 asks.
   *
   * @param duringGame Whether a game is under way, as the game service's
   *   `inProgress` says.
   */
  async setRelaxed(relaxed: boolean, duringGame: boolean): Promise<boolean> {
    const asks = relaxed && duringGame && !this.state().relaxed;
    if (asks && !(await this.confirm.ask(RELAXED_QUESTION))) return false;
    this.state.update((settings) => ({ ...settings, relaxed }));
    return true;
  }
}

/**
 * Returns the settings stored, each one that makes sense, else the default,
 * as for a setting kept before it was offered.
 */
function settingsFrom(saved: StoredFields | null): Settings {
  if (!saved) return DEFAULT_SETTINGS;
  const { sound, lessMotion, relaxed, touch, flickToDrop } = saved;
  return {
    sound: booleanOr(sound, DEFAULT_SETTINGS.sound),
    lessMotion: typeof lessMotion === "boolean" ? lessMotion : null,
    relaxed: booleanOr(relaxed, DEFAULT_SETTINGS.relaxed),
    touch: isOneOf(touch, TOUCH_WAYS) ? touch : DEFAULT_SETTINGS.touch,
    flickToDrop: booleanOr(flickToDrop, DEFAULT_SETTINGS.flickToDrop),
  };
}
