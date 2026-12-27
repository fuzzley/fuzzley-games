import type { BarOverflowAction } from "./bar_overflow.component";

/**
 * The overflow menu's item that opens How to play, for a bar with no room
 * for its button, worded once for every game.
 */
export const HELP_MENU_ACTION: BarOverflowAction<"help"> = {
  id: "help",
  label: "How to play",
  icon: "help",
};

/**
 * The overflow menu's item that opens the settings, for a bar with no room
 * for its button, worded once for every game.
 */
export const SETTINGS_MENU_ACTION: BarOverflowAction<"settings"> = {
  id: "settings",
  label: "Settings",
  icon: "settings",
};

/**
 * The overflow menu's item that starts a new game, for a bar with no room
 * for its button, worded once for every game.
 */
export const NEW_GAME_MENU_ACTION: BarOverflowAction<"new-game"> = {
  id: "new-game",
  label: "New game",
  icon: "plus",
};
