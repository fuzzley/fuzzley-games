import { keysOf } from "@fz/core/records";
import type { ChoiceOption } from "@fz/ui/radio_group";
import { SPEEDS, SPEED_INFO, type Speed } from "../../rules/speed";
import {
  DRAG_SPEEDS,
  type DragSpeed,
  TOUCH_WAYS,
  type TouchWay,
} from "../../view/input/touch";

/** What each way to slide by touch is called. */
export const TOUCH_NAMES: Readonly<Record<TouchWay, string>> = {
  drag: "Drag",
  buttons: "Buttons",
  tap: "Tap",
};

/** What each drag speed is called. */
export const DRAG_SPEED_NAMES: Readonly<Record<DragSpeed, string>> = {
  normal: "Normal",
  slow: "Slow",
  fast: "Fast",
};

/** The speeds, each with what it is like, as the settings offer them. */
export const SPEED_CHOICES: readonly ChoiceOption<Speed>[] = SPEEDS.map(
  (id) => ({ id, name: SPEED_INFO[id].name, detail: SPEED_INFO[id].says }),
);

/** The ways to slide by touch, as the settings offer them. */
export const TOUCH_CHOICES: readonly ChoiceOption<TouchWay>[] = TOUCH_WAYS.map(
  (id) => ({ id, name: TOUCH_NAMES[id] }),
);

/** How far a drag slides you, as the settings offer it. */
export const DRAG_SPEED_CHOICES: readonly ChoiceOption<DragSpeed>[] = keysOf(
  DRAG_SPEEDS,
).map((id) => ({ id, name: DRAG_SPEED_NAMES[id] }));
