// What the scripts under `tools/` take from the game, in types of their own.
// This module imports nothing, so `tsconfig.scripts.json`, which resolves
// modules as Node does, checks the scripts against it without reading the
// rules, which name their modules without extensions. The scripts' entry,
// `screenshot_api.ts`, is held to it in turn, so a name changed in the rules
// fails to compile there.

/** Describes a game under way as storage keeps it, so far as the scripts read it; the rest goes to storage as it is. */
export interface ScriptSavedGame {
  readonly score: number;
  readonly level: number;
  /** How many rows have cleared. */
  readonly rows: number;
}

/** Holds what `tools/check-layout.mjs` and `tools/capture-screenshots.mjs` take from the game: a game under way kept, where and how storage keeps it, how many squares the tray has across, and how the page writes its points. */
export interface ScreenshotApi {
  /** The names of the design's 13 boards, in its order, any of which `keptRun()` keeps. */
  readonly boards: readonly string[];
  /**
   * Returns a game under way set up on one of the design's boards, by its
   * name, as storage keeps it, for a page to take up.
   */
  readonly keptRun: (board: string) => ScriptSavedGame;
  /** How many squares the tray has across, wall to wall. */
  readonly columns: number;
  /** Returns points as the game writes them, grouped in thousands. */
  readonly formatPoints: (points: number) => string;
  /** Where storage keeps a game under way. */
  readonly savedGameKey: string;
  /** The version storage keeps a game under way under, which the page drops any other of. */
  readonly savedGameVersion: number;
}
