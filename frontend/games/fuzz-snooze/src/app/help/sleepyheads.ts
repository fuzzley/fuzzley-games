// The sleepyheads How to play lists, each number in their words the rules'
// own.

import { count } from "@fz/core/format";
import { type HelpEntry, helpEntries } from "@fz/game-ui/help_catalog";
import {
  KINDS,
  SLEEPER_KINDS,
  type SleeperKind,
} from "../../rules/flocks/kinds";
import type { Pictures } from "../../view/art/pictures";

/** Describes a kind of sleepyhead as How to play lists it. */
interface SleepyheadHelp {
  readonly name: string;
  /** What it does, or what wakes it, in a sentence or two. */
  readonly about: string;
}

/** What How to play says of each kind of sleepyhead. */
const SLEEPYHEADS: Readonly<Record<SleeperKind, SleepyheadHelp>> = {
  light: { name: "Light sleeper", about: `Wakes with ${sparksFor("light")}.` },
  yawner: {
    name: "Yawner",
    about: `Sends down yawns. Wakes with ${sparksFor("yawner")}.`,
  },
  deep: {
    name: "Deep sleeper",
    about: `Wakes with ${sparksFor("deep")}, and scores double.`,
  },
  tumbler: {
    name: "Tumbler",
    about:
      "Rolls out of the flock and lands on your rug. Push it or use a jolt to wake it.",
  },
  sinker: {
    name: "Sinker",
    about: "Pulls the flock down faster until you wake it.",
  },
};

/** Returns How to play's entries for the sleepyheads, in the order the waves bring them in, each with its picture once the scene has drawn them. */
export function sleepyheadEntries(
  pictures: Pictures | null,
): readonly HelpEntry[] {
  return helpEntries(
    SLEEPER_KINDS,
    (kind) => SLEEPYHEADS[kind],
    pictures?.sleepers,
  );
}

/** Returns how many sparks wake a kind of sleepyhead: "2 sparks". */
export function sparksFor(kind: SleeperKind): string {
  return count(KINDS[kind].sparks, "spark", "sparks");
}
