// What the scripts under `tools/` take from the game, in types of their own.
// This module imports nothing, so `tsconfig.scripts.json`, which resolves
// modules as Node does, checks the scripts against it without reading the
// rules, which name their modules without extensions. The scripts' entry,
// `screenshot_api.ts`, is held to it in turn, so a name changed in the rules
// fails to compile there.

/**
 * Names a moment of a game under way that the scripts have a page take up:
 * a sleeper about to land, which ends the game, and a flock a full jolt runs
 * far through.
 */
export type ScriptMoment = "landing" | "jolt";

/** Describes a game under way as storage keeps it, so far as the scripts read it; the rest goes to storage as it is. */
export interface ScriptSavedGame {
  readonly field: { readonly wave: number; readonly score: number };
}

/** Holds what `tools/check-layout.mjs` and `tools/capture-screenshots.mjs` take from the game: a game under way kept, where storage keeps it and the records, how the page writes a score and a wave, and how wide the sky is. */
export interface ScreenshotApi {
  /** Returns a game under way at a moment, as storage keeps it, for a page to take up. */
  readonly keptRun: (moment: ScriptMoment) => ScriptSavedGame;
  /** Where storage keeps a game under way. */
  readonly savedGameKey: string;
  /** The version storage keeps a game under way under, which the page drops any other of. */
  readonly savedGameVersion: number;
  /** Where storage keeps the records. */
  readonly recordsKey: string;
  /** The version storage keeps the records under, which the page drops any other of. */
  readonly recordsVersion: number;
  /** Returns points as the game writes them, grouped in thousands. */
  readonly formatPoints: (points: number) => string;
  /** What the line says as each wave's flock comes, from the first wave to the 99th. */
  readonly waveLines: readonly string[];
  /** How wide the sky is, in widths, each a fuzzball's. */
  readonly skyWidth: number;
}
