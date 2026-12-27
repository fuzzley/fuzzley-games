/** The kinds of sleeper, in the order the waves bring them in. */
export const SLEEPER_KINDS = [
  "light",
  "yawner",
  "deep",
  "tumbler",
  "sinker",
] as const;

/** Names a kind of sleeper. */
export type SleeperKind = (typeof SLEEPER_KINDS)[number];

/** Describes what tells a kind of sleeper from another in sparks and points; what only one kind does is the rules' own. */
export interface KindInfo {
  /** How many sparks wake one, a whole number from 1. */
  readonly sparks: number;
  /** How many times its height's points one of the flock is worth. */
  readonly worth: number;
}

/** Each kind of sleeper. */
export const KINDS: Readonly<Record<SleeperKind, KindInfo>> = {
  light: { sparks: 1, worth: 1 },
  yawner: { sparks: 1, worth: 1 },
  deep: { sparks: 2, worth: 2 },
  tumbler: { sparks: 1, worth: 1 },
  sinker: { sparks: 1, worth: 1 },
};
