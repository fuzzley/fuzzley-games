// A fuzzball hopping off the board as it is gathered: it swells, its fur
// on end and its eyes happy, fades as it goes, and leaves tufts and a
// thin ring behind as its copy sets off to its goal.

import type { KindId } from "../../../../rules/catalog/kinds";
import type { FeelTuning } from "../../config/feel";
import { RAISED } from "../../board/looks";
import { type Part, facing, moves, sets, spawns, tuftsOf } from "../../part";
import type { Standing } from "../../board/standing";

/**
 * Returns the parts of a fuzzball hopping off from a moment, its tufts more
 * and flying harder the more waves of its move came before its own.
 *
 * @param kind The kind it is gathered as, or null for the frizzball, which
 *   leaves no tufts, there being none of its fur.
 */
export function hopOff(
  { piece, at }: Standing,
  kind: KindId | null,
  atMs: number,
  before: number,
  feel: FeelTuning,
): readonly Part[] {
  const fadeMs = atMs + feel.hopMs * feel.hopFadeFrom;
  const fadeLengthMs = feel.hopMs * feel.hopFadeLength;
  return [
    facing(piece.id, atMs, "happy"),
    ...sets(piece.id, atMs, { raise: RAISED.moving }),
    ...moves(piece.id, atMs, feel.hopMs, "out", {
      scaleX: feel.hopScale,
      scaleY: feel.hopScale,
      lift: 1,
    }),
    ...moves(piece.id, fadeMs, fadeLengthMs, "in", { fade: 1 }),
    ...tuftsOf(
      kind,
      atMs,
      at,
      feel.bunchTufts + Math.min(feel.mostWaveTufts, before),
      feel.tuftPower + before * feel.tuftPowerPerWave,
    ),
    spawns({
      what: "ring",
      atMs,
      ms: feel.hopRingMs,
      at,
      radius: feel.hopRingSquares,
      ink: kind ?? "frizzball",
    }),
    { what: "leaves", piece: piece.id, atMs: fadeMs + fadeLengthMs },
    ...gatheredFrom({ piece, at }, atMs),
  ];
}

/** Returns the part of a fuzzball gathered from where it stands, which the goal of its kind counts, its copy free of the cage and bare of the burr gathering takes off, or none for any other piece. */
export function gatheredFrom(
  { piece, at }: Standing,
  atMs: number,
): readonly Part[] {
  return piece.what === "fuzzball"
    ? [
        {
          what: "gathered",
          atMs,
          piece: { ...piece, caged: false, burred: false },
          at,
        },
      ]
    : [];
}

/**
 * Returns the parts of a fuzzball a blast takes: wide-eyed a moment before
 * it is struck, then hopping off.
 */
export function struckOff(
  standing: Standing,
  kind: KindId | null,
  atMs: number,
  before: number,
  feel: FeelTuning,
): readonly Part[] {
  const looksMs = atMs - feel.struckLookMs;
  return [
    facing(standing.piece.id, looksMs, "eep"),
    ...sets(standing.piece.id, looksMs, { raise: RAISED.moving }),
    ...hopOff(standing, kind, atMs, before, feel),
  ];
}
