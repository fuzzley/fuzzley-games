import type { TouchWay } from "../../view/input/touch";

/** The name of each way to play by touch, as Settings and How to play show it. */
export const TOUCH_NAMES: Readonly<Record<TouchWay, string>> = {
  swipe: "Swipe",
  tap: "Tap a column",
  buttons: "Buttons",
};
