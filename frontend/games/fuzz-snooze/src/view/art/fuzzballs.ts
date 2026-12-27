import type { FuzzballKind } from "@fz/phaser/fuzzball";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";

/** Every fuzzball the game draws: each kind of sleeper, and you. */
export const FUZZBALLS = [...SLEEPER_KINDS, "you"] as const satisfies readonly (
  SleeperKind | "you"
)[];

/** Names a fuzzball the game draws. */
export type Fuzzball = (typeof FUZZBALLS)[number];

/** The house's kind each fuzzball is drawn as, by whose outline and ink the player tells it. */
export const HOUSE_KINDS = {
  light: "blue",
  yawner: "violet",
  deep: "amber",
  tumbler: "red",
  sinker: "green",
  you: "pink",
} as const satisfies Readonly<Record<Fuzzball, FuzzballKind>>;
