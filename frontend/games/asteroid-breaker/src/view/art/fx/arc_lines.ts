// Shared jagged-line primitives for static arcs: cutting a zigzagged main
// line and branches in an arc's own frame, laying it between two places on
// the field, and sizing arc strokes, written into reusable records so a frame
// of play allocates nothing.

import { clamp } from "@fz/core/math";
import { createRandom } from "@fz/core/random";
import { type ArtScale, ORIGIN } from "@fz/phaser/shapes";
import type { Moving, Place } from "../../../rules/torus";
import { between } from "../rocks/space";

/** Describes a jagged line, written again into a record made once: the places it runs through, and how many of them it now does. */
export interface ArcLine {
  count: number;
  readonly at: readonly Moving[];
}

/**
 * Describes an arc of static, written again into a record made once: its
 * main line, from end to end, and the branches off it, how many of them it
 * now has.
 */
export interface Arc {
  readonly main: ArcLine;
  readonly branches: readonly ArcLine[];
  branchCount: number;
}

/**
 * How an arc of static is cut, as the kit's `makeArc()`: a step of its
 * zigzag for so many units of its length, between the fewest steps and the
 * most; how far each kink is thrown, as a share of its length, less on an
 * arc longer than `swayUpTo` units, and how far the whole bows; and each
 * branch: how far it turns off the arc, in radians, how long it is, as a
 * share of the arc, and at most, in how many steps, and how far a kink of
 * it is thrown.
 */
export const ARC_CUT = {
  stepLength: 1.05,
  fewestSteps: 5,
  mostSteps: 12,
  sway: 0.065,
  swayUpTo: 9,
  bow: 0.05,
  branch: {
    turn: { least: 0.5, most: 0.95 },
    share: { least: 0.16, most: 0.26 },
    longest: 2.6,
    steps: 3,
    sway: 0.16,
  },
} as const;

/** The most branches an arc has. */
export const MOST_BRANCHES = 2;

/** The least a zap's arc runs, in field units, between the hull and the rock's rim: one to a rock any nearer the pod is drawn none. */
export const LEAST_ARC = 0.3;

/** Describes how a line of an arc is stroked: as wide as a share of the field's unit, never under a width in CSS pixels, and as opaque. */
export interface ArcStroke {
  readonly width: number;
  readonly least: number;
  readonly alpha: number;
}

/** Returns a line with room for so many places, running through none. */
export function createLine(places: number): ArcLine {
  return {
    count: 0,
    at: Array.from({ length: places }, () => ({ x: 0, y: 0 })),
  };
}

/** Writes one of a line's places. */
export function setAt(
  line: ArcLine,
  index: number,
  x: number,
  y: number,
): void {
  const at = line.at[index];
  if (at) {
    at.x = x;
    at.y = y;
  }
}

/** Returns a record an arc is written into, with room for its longest line and its branches, running through none. */
export function createArc(): Arc {
  return {
    main: createLine(ARC_CUT.mostSteps + 1),
    branches: Array.from({ length: MOST_BRANCHES }, () =>
      createLine(ARC_CUT.branch.steps + 1),
    ),
    branchCount: 0,
  };
}

/**
 * Writes a line that zigzags from one place to another, in so many steps,
 * each kink thrown to the other side of it from the last, as lightning's
 * are, into a record, as the kit's `zigzag()`.
 */
function zigzag(
  random: () => number,
  from: Readonly<Place>,
  toX: number,
  toY: number,
  steps: number,
  sway: number,
  into: ArcLine,
): void {
  const { x, y } = from;
  const dx = toX - x;
  const dy = toY - y;
  const bow = between(random, -ARC_CUT.bow, ARC_CUT.bow);
  let side = random() < 0.5 ? -1 : 1;
  setAt(into, 0, x, y);
  for (let i = 1; i < steps; i++) {
    const share = (i + between(random, -0.3, 0.3)) / steps;
    const off =
      side * between(random, 0.3, 1) * sway + bow * Math.sin(share * Math.PI);
    if (random() < 0.8) side = -side;
    setAt(into, i, x + dx * share - dy * off, y + dy * share + dx * off);
  }
  setAt(into, steps, toX, toY);
  into.count = steps + 1;
}

/** Returns how many steps an arc so long, in field units, zigzags in, as the kit's `makeArc()` counts them, one of no length as one of {@link LEAST_ARC}. */
export function arcSteps(length: number): number {
  return clamp(
    Math.round(Math.max(length, LEAST_ARC) / ARC_CUT.stepLength),
    ARC_CUT.fewestSteps,
    ARC_CUT.mostSteps,
  );
}

/**
 * Writes an arc's branch, the first or one after it, off a place on its main
 * line, of an arc so long, in field units, into a record, in shares of the
 * arc's length, as the kit's `makeArc()`: turned off to one side, the next
 * to the other.
 */
function cutBranch(
  random: () => number,
  index: number,
  start: Readonly<Place>,
  cut: number,
  into: ArcLine,
): void {
  const { branch } = ARC_CUT;
  const side = index % 2 === 0 ? 1 : -1;
  const angle = side * between(random, branch.turn.least, branch.turn.most);
  const reach =
    Math.min(
      branch.longest,
      cut * between(random, branch.share.least, branch.share.most),
    ) / cut;
  zigzag(
    random,
    start,
    start.x + Math.cos(angle) * reach,
    start.y + Math.sin(angle) * reach,
    branch.steps,
    branch.sway,
    into,
  );
}

/**
 * Writes an arc of static so long, in field units, cut from a seed, with so
 * many branches, `MOST_BRANCHES` at most, into a record and returns it, as
 * the kit's `makeArc()` cuts one: in its own frame, each place as far
 * along it and as far across it as a share of its length, its start at
 * (0, 0) and its end at (1, 0), so {@link placeArc} lays it between any two
 * places, stretched and turned, as the kit's would be cut between them.
 * One of no length is cut as one of {@link LEAST_ARC}.
 */
export function cutArc(
  length: number,
  seed: number,
  branches: number,
  into: Arc,
): Arc {
  const random = createRandom(seed * 613 + 11);
  const cut = Math.max(length, LEAST_ARC);
  const steps = arcSteps(cut);
  const sway = ARC_CUT.sway * Math.min(1, ARC_CUT.swayUpTo / cut);
  zigzag(random, ORIGIN, 1, 0, steps, sway, into.main);
  into.branchCount = Math.min(branches, into.branches.length);
  for (let i = 0; i < into.branchCount; i++) {
    const line = into.branches[i];
    const start = into.main.at[2 + Math.floor(random() * (steps - 3))];
    if (line && start) cutBranch(random, i, start, cut, line);
  }
  return into;
}

/** Writes a line cut in an arc's own frame laid between two places into another line. */
function placeLine(
  cut: ArcLine,
  from: Readonly<Place>,
  dx: number,
  dy: number,
  into: ArcLine,
): void {
  for (let i = 0; i < cut.count; i++) {
    const { x, y } = cut.at[i] ?? ORIGIN;
    setAt(into, i, from.x + x * dx - y * dy, from.y + x * dy + y * dx);
  }
  into.count = cut.count;
}

/**
 * Writes an arc cut in its own frame (`cutArc()`) laid between two places,
 * in field units, into a record and returns it: stretched to run from the
 * one to the other and turned their way.
 */
export function placeArc(
  cut: Arc,
  from: Readonly<Place>,
  to: Readonly<Place>,
  into: Arc,
): Arc {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  placeLine(cut.main, from, dx, dy, into.main);
  into.branchCount = Math.min(cut.branchCount, into.branches.length);
  for (let i = 0; i < into.branchCount; i++) {
    const line = cut.branches[i];
    const placed = into.branches[i];
    if (line && placed) placeLine(line, from, dx, dy, placed);
  }
  return into;
}

/** Returns how wide a stroke of an arc's line of a weight is drawn at a scale, in device pixels. */
export function arcWidth(
  stroke: ArcStroke,
  weight: number,
  scale: ArtScale,
): number {
  return Math.max(
    stroke.least * scale.pixelRatio,
    stroke.width * weight * scale.unit,
  );
}
