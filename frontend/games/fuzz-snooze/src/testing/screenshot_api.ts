import { formatPoints } from "@fz/core/format";
import { SAVED_GAME } from "../app/play/saved_game";
import { RECORDS } from "../app/stats/records";
import { SKY_WIDTH } from "../rules/field/sky";
import { flockOfWave } from "../rules/flocks/flocks";
import { waveLine } from "../rules/run/describe";
import { keptGame } from "./kept_games";
import type { ScreenshotApi } from "./script_api";

/** The waves whose lines the scripts take: far more than a game lasts. */
const WAVES = Array.from({ length: 99 }, (_, at) => at + 1);

/** What the scripts under `tools/` take from the game, which they load through Vite. */
export const SCREENSHOT_API: ScreenshotApi = {
  keptRun: keptGame,
  savedGameKey: SAVED_GAME.key,
  savedGameVersion: SAVED_GAME.version,
  recordsKey: RECORDS.key,
  recordsVersion: RECORDS.version,
  formatPoints,
  waveLines: WAVES.map((wave) => waveLine(wave, flockOfWave(wave).name)),
  skyWidth: SKY_WIDTH,
};
