import { formatPoints } from "@fz/core/format";
import { isOneOf } from "@fz/core/records";
import { SAVED_GAME } from "../app/play/saved_game";
import { COLUMNS } from "../rules/tray/tray";
import { keptRun } from "./kept_run";
import { SCENE_NAMES, gameOfScene } from "./scenes";
import type { ScreenshotApi } from "./script_api";

/**
 * What the scripts under `tools/` take from the game, which they load
 * through Vite: a game under way set up on one of the design's boards and
 * kept as the game keeps one, for the page to take up, where and under
 * which version it is kept, how many squares the tray has across, and
 * points as the game writes them.
 */
export const SCREENSHOT_API: ScreenshotApi = {
  boards: SCENE_NAMES,
  keptRun: (board) => {
    if (!isOneOf(board, SCENE_NAMES)) {
      throw new Error(`The design has no board named "${board}".`);
    }
    return keptRun(gameOfScene(board));
  },
  columns: COLUMNS,
  formatPoints,
  savedGameKey: SAVED_GAME.key,
  savedGameVersion: SAVED_GAME.version,
};
