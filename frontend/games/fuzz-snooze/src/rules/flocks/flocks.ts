import { itemAt } from "@fz/core/records";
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

/** The flocks, the first wave's first. */
export const FLOCKS: readonly FlockPlan[] = [
  {
    name: "Two pillows",
    rows: [".ss.ss.", "sss.sss", ".ss.ss."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 5000,
  },
  {
    name: "First yawn",
    rows: ["..y.y..", ".ss.ss.", "sss.sss"],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 5000,
  },
  {
    name: "Bunk beds",
    rows: ["ss...ss", "dd...dd", "ss...ss", "ss...ss"],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 4600,
  },
  {
    name: "Rolling over",
    rows: ["t.....t", ".sssss.", "..sys..", "...s..."],
    sway: "ripple",
    swayWidth: 0.7,
    swayMs: 5000,
  },
  {
    name: "The big yawn",
    rows: ["..yyy..", ".s...s.", ".s...s.", ".ds.sd.", "..sss.."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 4600,
  },
  {
    name: "Lead weight",
    rows: ["sssksss", ".ss.ss.", "..s.s..", "..t.t.."],
    sway: "ripple",
    swayWidth: 0.7,
    swayMs: 4600,
  },
  {
    name: "Patchwork quilt",
    rows: ["ss.dd.s", "ss.dd.s", ".y.ss.y", "t..ss.t"],
    sway: "counter",
    swayWidth: 0.5,
    swayMs: 5000,
  },
  {
    name: "Hammock",
    rows: ["s.....s", "ss...ss", ".sdkds.", "..yty.."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 4200,
  },
  {
    name: "Heart of the night",
    rows: [".ss.ss.", "sysssys", ".sdkds.", "..sts..", "...s..."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 4200,
  },
  {
    name: "Stairs to bed",
    rows: ["s......", "ds.....", "ydss...", "sksst.."],
    sway: "ripple",
    swayWidth: 0.8,
    swayMs: 4200,
  },
  {
    name: "Two clouds",
    rows: [".ss.ss.", "sss.sss", ".dy.yd.", ".kt.tk."],
    sway: "counter",
    swayWidth: 0.5,
    swayMs: 4600,
  },
  {
    name: "Tossing and turning",
    rows: ["ss...yy", ".ss.dd.", "..tkt..", ".dd.ss.", "yy...ss"],
    sway: "counter",
    swayWidth: 0.6,
    swayMs: 4200,
  },
  {
    name: "New moon",
    rows: ["..ssss.", ".sdd...", ".sk....", ".sdd...", "..ytss."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 4000,
  },
  {
    name: "Curtains",
    rows: ["yssdssy", "kssdssk", "tssdsst"],
    sway: "ripple",
    swayWidth: 0.8,
    swayMs: 4000,
  },
  {
    name: "Diamond in the fluff",
    rows: ["...y...", "..sds..", ".sskss.", "..sds..", "...t..."],
    sway: "ripple",
    swayWidth: 0.8,
    swayMs: 4000,
  },
  {
    name: "Picket fence",
    rows: ["ddd.ddd", "sss.sss", "sss.sss", "k.y.y.k", "t.....t"],
    sway: "counter",
    swayWidth: 0.5,
    swayMs: 4200,
  },
  {
    name: "Down we go",
    rows: ["ddddddd", ".ykyky.", "..ttt..", "...s..."],
    sway: "together",
    swayWidth: 0.8,
    swayMs: 3800,
  },
  {
    name: "Bookends",
    rows: ["kd...dk", "ys...sy", "ts...st", "ss...ss", "dd...dd"],
    sway: "counter",
    swayWidth: 0.5,
    swayMs: 4000,
  },
  {
    name: "Snore choir",
    rows: ["yyyyyyy", "sdsdsds", ".k.t.k."],
    sway: "ripple",
    swayWidth: 0.8,
    swayMs: 3800,
  },
  {
    name: "The whole dorm",
    rows: ["ydkykdy", "dssdssd", "tssdsst", "sk.y.ks", "sss.sss"],
    sway: "ripple",
    swayWidth: 0.8,
    swayMs: 3800,
  },
];

/** The wave whose flock comes round again first, once every flock has come. */
const COMES_ROUND_FROM = 9;

/**
 * Returns the flock a wave brings, the first wave being 1: each flock in
 * turn, and then those from the 9th on, over and over.
 */
export function flockOfWave(wave: number): FlockPlan {
  if (wave <= FLOCKS.length) return itemAt(FLOCKS, wave - 1);
  const skipped = COMES_ROUND_FROM - 1;
  const round = FLOCKS.length - skipped;
  return itemAt(FLOCKS, skipped + ((wave - 1 - FLOCKS.length) % round));
}
