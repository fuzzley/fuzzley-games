import type { Settings } from "../app/settings/settings.service";

/** Settings a player may have, each changed from where a player starts. */
export const CHANGED_SETTINGS: Settings = {
  sound: false,
  speed: "slow",
  lessMotion: false,
  way: "buttons",
  dragSpeed: "fast",
  alwaysSpark: true,
};
