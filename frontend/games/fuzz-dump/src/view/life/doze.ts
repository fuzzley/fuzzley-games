// When a fuzzball at rest dozes: left under others long enough since it
// last woke, as it came to rest, as a clump landed beside it, or as a shake
// settled.

import { hashShareOf } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { COLUMNS, type Tray } from "../../rules/tray/tray";
import type { PlayMs } from "../timeline/play_ms";
import type { LifeFeel } from "./life_feel";
import type { LifeMemory } from "./moods";

/** The salt of each draw dozing takes from `hashShareOf()`, by what it draws, a word in ASCII. */
const DOZE_SALTS = {
  /** How long before play began a fuzzball the life knows nothing of last woke: "woke". */
  wokeBefore: 0x776f6b65,
} as const satisfies Readonly<Record<string, number>>;

/**
 * Returns whether the fuzzball at a place in the tray dozes at a time of
 * play: under as many others as the feel says, straight above it, and awake
 * longer than the feel lets it stay so. An empty place dozes not.
 */
export function isDozing(
  tray: Tray,
  place: number,
  memory: LifeMemory,
  now: PlayMs,
  life: LifeFeel,
): boolean {
  const cell = itemAt(tray, place);
  return (
    cell !== null &&
    isUnder(tray, place, life.dozeUnder) &&
    now - wokeAtOf(tray, place, cell.id, memory, life) > life.dozeAfterMs
  );
}

/** Returns whether a fuzzball has so many others straight above it, one on another. */
function isUnder(tray: Tray, place: number, others: number): boolean {
  for (let above = 1; above <= others; above++) {
    const over = place - above * COLUMNS;
    if (over < 0 || itemAt(tray, over) === null) return false;
  }
  return true;
}

/**
 * Returns when a fuzzball last woke: as it last came to rest, as a clump
 * came to rest beside it, or as the last shake settled. One the life knows
 * nothing of, there before it began to remember, woke a while before play
 * began, as its id draws it, so those there together doze one by one.
 */
function wokeAtOf(
  tray: Tray,
  place: number,
  id: number,
  memory: LifeMemory,
  life: LifeFeel,
): number {
  let woke =
    memory.wokeAt.get(id) ??
    -hashShareOf(id, 0, 0, DOZE_SALTS.wokeBefore) * life.dozeAfterMs;
  // The four places beside, read by hand, as `neighborsOf()` makes a list
  // for each fuzzball in each frame.
  const x = place % COLUMNS;
  if (place >= COLUMNS) woke = landedBy(tray, place - COLUMNS, memory, woke);
  if (x > 0) woke = landedBy(tray, place - 1, memory, woke);
  if (x < COLUMNS - 1) woke = landedBy(tray, place + 1, memory, woke);
  if (place + COLUMNS < tray.length) {
    woke = landedBy(tray, place + COLUMNS, memory, woke);
  }
  return memory.shookAt === null
    ? woke
    : Math.max(woke, memory.shookAt + life.shakeSettlesMs);
}

/** Returns the later of a time and when the clump of the fuzzball at a place beside landed, where the life knows it. */
function landedBy(
  tray: Tray,
  beside: number,
  memory: LifeMemory,
  woke: number,
): number {
  const cell = itemAt(tray, beside);
  const landed = cell === null ? undefined : memory.landedAt.get(cell.id);
  return landed === undefined ? woke : Math.max(woke, landed);
}
