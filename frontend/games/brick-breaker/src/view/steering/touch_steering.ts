import { isOneOf } from "@fz/core/records";

/** Every way a finger may steer the paddle: by dragging it from anywhere, or by the paddle following it. */
export const TOUCH_STEERINGS = ["drag", "follow"] as const;

/** Says how a finger steers the paddle. */
export type TouchSteering = (typeof TOUCH_STEERINGS)[number];

/** Returns whether a value is a way a finger may steer the paddle. */
export function isTouchSteering(value: unknown): value is TouchSteering {
  return isOneOf(value, TOUCH_STEERINGS);
}
