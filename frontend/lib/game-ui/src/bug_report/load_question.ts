import type { ConfirmRequest } from "@fz/ui/confirm";

/**
 * What loading a reported game asks before it throws away the game in
 * progress, worded once for every game that calls it that.
 */
export const LOAD_QUESTION: ConfirmRequest = {
  title: "Load this game?",
  message: "You'll lose the game in progress.",
  confirmLabel: "Load",
  tone: "danger",
};
