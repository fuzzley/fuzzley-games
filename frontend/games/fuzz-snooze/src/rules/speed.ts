import { isOneOf } from "@fz/core/records";
import type { Tuning } from "./tuning";

/** The speeds a game is played at, in the order the settings offer them. */
export const SPEEDS = ["normal", "slow"] as const;

/** Names a speed the player picks, which a game keeps from its start to its end. */
export type Speed = (typeof SPEEDS)[number];

/** Describes a speed: what it is called, and how fast the sleepers go at it. */
export interface SpeedInfo {
  readonly name: string;
  /** How fast the sleepers do what they do, against Normal's 1: what the tuning's `pace` is multiplied by. You, your sparks and your static go alike at every speed. */
  readonly pace: number;
  /** What the speed is like, for the settings. */
  readonly says: string;
}

/** Each speed. */
export const SPEED_INFO: Readonly<Record<Speed, SpeedInfo>> = {
  normal: { name: "Normal", pace: 1, says: "The usual pace." },
  slow: {
    name: "Slow",
    pace: 0.75,
    says: "The sleepyheads move at 3/4 speed.",
  },
};

/** Returns whether a value names a speed. */
export function isSpeed(value: unknown): value is Speed {
  return isOneOf(value, SPEEDS);
}

/** Returns the numbers a game plays by at a speed, given Normal's. */
export function tuningAt(speed: Speed, normal: Tuning): Tuning {
  return { ...normal, pace: normal.pace * SPEED_INFO[speed].pace };
}
