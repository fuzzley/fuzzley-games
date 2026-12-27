import type { SleeperKind } from "./kinds";

/** Describes how a flock's rows sway against each other. */
export interface SwayInfo {
  /** How far each row's sway is behind that of the row under it, as a share of a whole sway there and back. */
  readonly lag: number;
}

/** The ways a flock's rows sway: all as one, each a little behind the one under it, or each against it. */
export const SWAYS = {
  together: { lag: 0 },
  ripple: { lag: 1 / 8 },
  counter: { lag: 1 / 2 },
} as const satisfies Record<string, SwayInfo>;

/** Names a way a flock's rows sway. */
export type Sway = keyof typeof SWAYS;

/** The letter a flock's plan writes each kind of sleeper with; a dot is an empty place. */
export const LETTERS = {
  s: "light",
  y: "yawner",
  d: "deep",
  t: "tumbler",
  k: "sinker",
} as const satisfies Record<string, SleeperKind>;

/** Describes a flock as it is written, before a wave brings it. */
export interface FlockPlan {
  /** What the player reads as its wave starts, up to 4 words. */
  readonly name: string;
  /** Its rows, the top one first, each as many places wide, a letter of {@link LETTERS} or a dot for each. */
  readonly rows: readonly string[];
  readonly sway: Sway;
  /** How far a row sways to each side of the sky's middle, in widths. */
  readonly swayWidth: number;
  /** How long a row takes to sway there and back, in milliseconds, at Normal's pace. */
  readonly swayMs: number;
}

/**
 * Returns the flock a wave brings, the first wave being 1.
 *
 * Stand-in: the first wave's flock, whatever the wave.
 */
export function flockOfWave(_wave: number): FlockPlan {
  return {
    name: "Two pillows",
    rows: [".ss.ss.", "sss.sss", ".ss.ss."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 5000,
  };
}
