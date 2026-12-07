// The arcs crawling over the pod's hull at full static: pre-cut from facet
// to facet for fine and small pods, and placed where the pod sits each frame
// without allocating.

import { lerp } from "@fz/core/math";
import { createRandom } from "@fz/core/random";
import { type ArtScale, ORIGIN } from "@fz/phaser/shapes";
import { isStaticFull } from "../../../rules/sparks/charge";
import type { BeltPalette } from "../../colors/palette";
import type { Drawn, FieldView } from "../../field/frame";
import { isFine } from "../rocks/rock_art";
import { between } from "../rocks/space";
import { HULL_RUNS, type HullRun } from "../ship/pod_shape";
import { type ArcLine, type ArcStroke, createLine, setAt } from "./arc_lines";

/**
 * The arcs crawling over the hull at full static, as the kit's `podSvg()`
 * draws them: how many, fewer where the pod is drawn without its fine
 * marks; how far each runs past the middles of the two facets it joins, at
 * each end, as a share of the run between them; in how many steps, each
 * kink thrown as far as a share of its length either way; and how often
 * they crawl anew where motion is welcome, in milliseconds.
 */
const HULL_ARCS = {
  most: 3,
  fewer: 2,
  overrun: 0.15,
  steps: 4,
  sway: 0.2,
  everyMs: 100,
} as const;

/**
 * How the arcs crawling over the hull are stroked, back to front, as the
 * kit's: in the pilot's ink, then a core in {@link HULL_ARC_CORE}.
 */
export const HULL_STROKES: readonly (ArcStroke & {
  readonly tone: "ink" | "core";
})[] = [
  { tone: "ink", width: 0.17, least: 2.2, alpha: 0.5 },
  { tone: "core", width: 0.06, least: 1, alpha: 1 },
];

/** The color of the core of the arcs crawling over the hull, in every palette, as the kit's: white. */
export const HULL_ARC_CORE = 0xffffff;

/**
 * Returns the ink the arcs crawling over the hull are drawn in, the
 * pilot's, or null where none crawl: short of full static, at which the
 * next dash is a zap, or with no pilot at the controls.
 */
export function hullArcInk(
  field: Pick<FieldView, "charge" | "sparking" | "crew">,
  palette: Pick<BeltPalette, "pilots" | "accent">,
): number | null {
  const { pilot } = field.crew;
  if (pilot === null || !isStaticFull(field)) return null;
  return palette.pilots[pilot] ?? palette.accent;
}

/**
 * How many sets of the arcs crawling over the hull are cut, once, each from
 * its own seed, which they crawl through in turn, about three seconds'
 * worth before the first comes round again.
 */
export const HULL_ARC_SEEDS = 32;

/**
 * Returns the seed the arcs crawling over the hull are cut from at a time,
 * in milliseconds: a new one every so often where motion is welcome, so
 * they crawl, and the same one always where it isn't, so they hold still.
 */
export function hullArcSeed(now: number, motion: boolean): number {
  return motion ? Math.floor(now / HULL_ARCS.everyMs) % HULL_ARC_SEEDS : 0;
}

/** Returns records the arcs crawling over the hull are written into, as many as there are at most. */
export function createHullArcs(): readonly ArcLine[] {
  return Array.from({ length: HULL_ARCS.most }, () =>
    createLine(HULL_ARCS.steps + 1),
  );
}

/**
 * Writes a jagged line along a run of the hull, past each end by the hull
 * arcs' overrun, each kink thrown either way, as the kit's `jagged()`, in
 * field units about the pod's middle, its nose along x, into a record.
 */
function jagged(
  random: () => number,
  { from, to }: HullRun,
  into: ArcLine,
): void {
  const { overrun, steps, sway } = HULL_ARCS;
  const startX = lerp(from.x, to.x, -overrun);
  const startY = lerp(from.y, to.y, -overrun);
  const dx = lerp(from.x, to.x, 1 + overrun) - startX;
  const dy = lerp(from.y, to.y, 1 + overrun) - startY;
  for (let i = 0; i <= steps; i++) {
    const share = i / steps;
    const off = i === 0 || i === steps ? 0 : between(random, -sway, sway);
    setAt(
      into,
      i,
      startX + dx * share - dy * off,
      startY + dy * share + dx * off,
    );
  }
  into.count = steps + 1;
}

/**
 * Returns so many arcs crawling over the hull, cut from a seed, spread round
 * the hull's runs (`HULL_RUNS`) from one the seed picks, in field units
 * about the pod's middle, its nose along x, as the kit's `podSvg()` cuts
 * them.
 */
function cutHullArcs(seed: number, count: number): readonly ArcLine[] {
  const random = createRandom(seed * 613 + 11);
  const runs = HULL_RUNS.length;
  const first = Math.floor(between(random, 0, runs));
  return Array.from({ length: count }, (_, i) => {
    const line = createLine(HULL_ARCS.steps + 1);
    const run = HULL_RUNS[(first + Math.floor((i * runs) / count)) % runs];
    if (run) jagged(random, run, line);
    return line;
  });
}

/**
 * The arcs crawling over the hull, cut once from each of
 * {@link HULL_ARC_SEEDS} seeds: three where the pod's fine marks show, and
 * two, spread as the kit spreads two, where they don't, as its `small`.
 */
const HULL_ARC_CUTS = {
  fine: Array.from({ length: HULL_ARC_SEEDS }, (_, seed) =>
    cutHullArcs(seed, HULL_ARCS.most),
  ),
  small: Array.from({ length: HULL_ARC_SEEDS }, (_, seed) =>
    cutHullArcs(seed, HULL_ARCS.fewer),
  ),
} as const;

/**
 * Writes the arcs crawling over the hull of a pod drawn at a scale, cut from
 * a seed, onto the field where the pod is drawn, turned as it is, into
 * records, and returns how many: three, or two where the pod's fine marks
 * don't show, as many as the records hold.
 */
export function hullArcs(
  seed: number,
  scale: ArtScale,
  pod: Readonly<Drawn>,
  into: readonly ArcLine[],
): number {
  const cuts = HULL_ARC_CUTS[isFine(scale) ? "fine" : "small"];
  const arcs = cuts[seed % HULL_ARC_SEEDS] ?? [];
  const cos = Math.cos(pod.angle);
  const sin = Math.sin(pod.angle);
  const count = Math.min(arcs.length, into.length);
  for (let line = 0; line < count; line++) {
    const cut = arcs[line];
    const placed = into[line];
    if (cut && placed) {
      for (let i = 0; i < cut.count; i++) {
        const { x, y } = cut.at[i] ?? ORIGIN;
        setAt(placed, i, pod.x + x * cos - y * sin, pod.y + x * sin + y * cos);
      }
      placed.count = cut.count;
    }
  }
  return count;
}
