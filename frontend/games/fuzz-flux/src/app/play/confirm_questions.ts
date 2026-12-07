// Confirmation prompts shown before discarding a level in progress.

import type { ConfirmRequest } from "@fz/ui/confirm";

/** What is lost as a level in progress is left, which each question says. */
const MOVES_LOST = "You'll lose the moves you've made.";

/** What Restart, and Try again before a level's end, ask before the moves made on a level are lost. */
export const RESTART_QUESTION: ConfirmRequest = {
  title: "Restart this level?",
  message: MOVES_LOST,
  confirmLabel: "Restart",
  tone: "danger",
};

/** What loading a reported game asks before the moves made on the level in progress are lost, as every game's loader asks it. */
export const LOAD_QUESTION: ConfirmRequest = {
  title: "Load this game?",
  message: MOVES_LOST,
  confirmLabel: "Load",
  tone: "danger",
};

/** What the debug menu's Play the certificate asks before the moves made on the level in play are lost. */
export const LINE_QUESTION: ConfirmRequest = {
  title: "Play the certificate?",
  message: MOVES_LOST,
  confirmLabel: "Play the certificate",
  tone: "danger",
};

/** Returns what playing a level, by its number, asks before the moves made on the level in progress are lost. */
export function levelQuestion(level: number): ConfirmRequest {
  const play = `Play level ${String(level)}`;
  return {
    title: `${play}?`,
    message: MOVES_LOST,
    confirmLabel: play,
    tone: "danger",
  };
}

/** Returns what playing a deal of the level in play, by its number, asks before the moves made on it are lost. */
export function dealQuestion(deal: number): ConfirmRequest {
  const play = `Play deal ${String(deal)}`;
  return {
    title: `${play}?`,
    message: MOVES_LOST,
    confirmLabel: play,
    tone: "danger",
  };
}
