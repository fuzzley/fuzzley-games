// How long the pile is busy after a rest or a shake, and when each part of
// that moment happens, from its start, in steps, which are milliseconds.
// The clock keeps the pile busy until the moment is over, and the view
// places its tracks by the same beats, so what is drawn and what is played
// end together. Ported from the arithmetic of the design's view.mjs:
// lock(), clear(), fallAll(), shake() and nodOff().

import { itemAt } from "@fz/core/records";
import type { RestRecord, ShakeRecord } from "../game/records";
import { PINNED_TIMING, type Timing } from "../timing";
import { COLUMNS, type Fall, ROWS, SKY_ROWS } from "../tray/tray";

/** Describes when one fall of a wave starts and lands. */
export interface FallBeats {
  /** When it starts to fall: the wave's fall, or later where one of its fuzzballs is still falling. */
  readonly fromMs: number;
  readonly landMs: number;
}

/** Describes when each part of a wave happens, from the start of the moment it is part of. */
export interface WaveBeats {
  /** When static starts to run along its full rows. */
  readonly startMs: number;
  /** When its rows' first fuzzballs hop off, by the left wall; each square to the right hops `sparkSquareMs` later. */
  readonly clearMs: number;
  /** When what it cut loose starts to fall. */
  readonly fallMs: number;
  /** Each of its falls, in the record's order. */
  readonly falls: readonly FallBeats[];
  /** When the last of what fell has landed, its fall where nothing fell. */
  readonly landMs: number;
}

/** Describes when a shake's fuzzballs tumble, from its start. */
export interface TumbleBeats {
  /** When the rattle ends and the first may let go; each lets go within `letGoWithinMs` of it, and lands `groupFallMsOf()` its rows later. */
  readonly letGoMs: number;
  /** When the last of them has landed, however late within that each let go. */
  readonly landMs: number;
}

/** Describes when each part of a record's moment happens, from its start; the view places its tracks by it. */
export interface Beats {
  /** A shake's tumble, or null for a rest. */
  readonly tumble: TumbleBeats | null;
  /** Each wave's beats, in the record's order: a shake's rows, where they fill, are one wave. */
  readonly waves: readonly WaveBeats[];
  /** When the pile is at rest again, and the next clump may come down: the moment's end and the entry's wait. */
  readonly readyAfterMs: number;
}

/** Returns the beats of a clump's rest or a shake, each number they read in a timing, the pinned one unless given. */
export function beatsOf(
  record: RestRecord | ShakeRecord,
  timing: Timing = PINNED_TIMING,
): Beats {
  return "waves" in record
    ? restBeats(record, timing)
    : shakeBeats(record, timing);
}

/**
 * Returns how long the end of a game takes, by a timing, the pinned one
 * unless given: the pile nods off from where the clumps come in out to the
 * tray's far corner, and the end goes on a while after, in whole steps.
 *
 * The corner, half the tray's width across and its 14 rows down, lies
 * past every fuzzball's middle, so the sketch bounds the nod off by it.
 */
export function nodOffMs(timing: Timing = PINNED_TIMING): number {
  const { nodOffSquareMs, nodOffTailMs } = timing;
  const across = COLUMNS / 2;
  const down = ROWS - SKY_ROWS;
  const toCorner = Math.sqrt(across * across + down * down);
  return Math.ceil(toCorner * nodOffSquareMs) + nodOffTailMs;
}

/** Returns how long a group takes to fall so many rows, or a tumbling fuzzball once it lets go, by a timing, the pinned one unless given. */
export function groupFallMsOf(
  rows: number,
  timing: Timing = PINNED_TIMING,
): number {
  return itemAt(timing.groupFallMsByRows, rows - 1);
}

/** Returns a rest's beats: its chain's waves, one after another. */
function restBeats({ waves }: RestRecord, timing: Timing): Beats {
  const { firstWaveAfterMs, betweenWavesMs } = timing;
  const beats: WaveBeats[] = [];
  let at = waves.length > 0 ? firstWaveAfterMs : 0;
  for (const { falls } of waves) {
    const wave = waveBeats(falls, at, timing);
    beats.push(wave);
    at = wave.landMs + betweenWavesMs;
  }
  return { tumble: null, waves: beats, readyAfterMs: readyAfter(at, timing) };
}

/** Returns a shake's beats: the rattle, the tumble, and the rows that fill as one wave. */
function shakeBeats(
  { falls, rows, settle }: ShakeRecord,
  timing: Timing,
): Beats {
  const { rattleMs, letGoWithinMs, afterTumbleMs, betweenWavesMs } = timing;
  const tumble = {
    letGoMs: rattleMs,
    landMs: Math.max(
      rattleMs,
      ...falls.map(
        ({ by }) => rattleMs + letGoWithinMs + groupFallMsOf(by, timing),
      ),
    ),
  };
  const at = tumble.landMs + afterTumbleMs;
  if (rows.length === 0) {
    return { tumble, waves: [], readyAfterMs: readyAfter(at, timing) };
  }
  const wave = waveBeats(settle, at, timing);
  return {
    tumble,
    waves: [wave],
    readyAfterMs: readyAfter(wave.landMs + betweenWavesMs, timing),
  };
}

/**
 * Returns a wave's beats from when it starts: static crosses its rows a
 * square at a time, each fuzzball frizzes and hops off, and what it cut
 * loose falls, a fuzzball that falls again waiting until it has landed.
 */
function waveBeats(
  falls: readonly Fall[],
  startMs: number,
  timing: Timing,
): WaveBeats {
  const { sparkSquareMs, frizzHoldMs, hopMs, beforeFallMs } = timing;
  const fallMs =
    startMs + COLUMNS * sparkSquareMs + frizzHoldMs + hopMs + beforeFallMs;
  const landedAt = new Map<number, number>();
  const fallBeats = falls.map(({ cells, by }) => {
    const fromMs = Math.max(
      fallMs,
      ...cells.map(({ cell }) => landedAt.get(cell.id) ?? fallMs),
    );
    const landMs = fromMs + groupFallMsOf(by, timing);
    for (const { cell } of cells) {
      landedAt.set(cell.id, landMs);
    }
    return { fromMs, landMs };
  });
  return {
    startMs,
    clearMs: startMs + frizzHoldMs,
    fallMs,
    falls: fallBeats,
    landMs: Math.max(fallMs, ...fallBeats.map(({ landMs }) => landMs)),
  };
}

/** Returns when the next clump may come down, once a moment that ends at a time is over. */
function readyAfter(endMs: number, { entryMs }: Timing): number {
  return endMs + entryMs;
}
