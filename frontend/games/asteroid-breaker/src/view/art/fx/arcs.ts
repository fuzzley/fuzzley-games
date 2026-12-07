// A zap's arcs of static: leaping from the pod's hull to the rim of each
// rock the zap strikes, anew every few frames where motion is welcome,
// fading, with a spark where each lands, written into records made once so a
// frame of play allocates none.

import { shareDone } from "@fz/core/math";
import {
  type ArtFrame,
  type ArtScale,
  ORIGIN,
  centered,
  polygon,
} from "@fz/phaser/shapes";
import {
  type Moving,
  type Place,
  type Torus,
  across,
  copyShift,
  wrap,
} from "../../../rules/torus";
import { ROCK_RADIUS } from "../../../rules/tuning";
import type { BeltPalette } from "../../colors/palette";
import {
  type FieldEvent,
  type FieldView,
  rockKindOf,
  rockSizeOf,
} from "../../field/frame";
import {
  ARC_CUT,
  type Arc,
  type ArcStroke,
  LEAST_ARC,
  arcSteps,
  createArc,
  cutArc,
  placeArc,
} from "./arc_lines";
import { rimToward } from "./breaks/impact";
import { sparkPoints } from "./breaks/shapes";
import {
  type Energy,
  type Halo,
  type WrittenHalo,
  energyOf,
  haloAlpha,
} from "./energy";

/**
 * A zap's arc, as the kit's `zapFx()`: how long it lasts, in milliseconds,
 * how often it leaps anew where motion is welcome, from when it fades to
 * nothing at its end, and how many branches its first leap has and each
 * after it.
 */
const ZAP_ARC = {
  ms: 180,
  leapMs: 45,
  fadeFromMs: 90,
  firstBranches: 2,
  branches: 1,
} as const;

/** How far from the pod's middle a zap's arc leaps from, in field units: past its hull, as the kit's zap mock leaps. */
export const ARC_FROM = 1.2;

/** How far into a rock a zap's arc lands, as a share of how far its rim lies from its middle toward the pod, as the kit's zap mock lands it. */
export const ARC_RIM = 0.86;

/**
 * How many seeds a zap's arcs are cut from for each count of steps, as a
 * held hit's sparks are: cut once, so a zap makes nothing as it strikes,
 * each leap's chosen by the kit's seed for it.
 */
export const ZAP_ARC_SEEDS = 32;

/**
 * A zap's arcs, cut once: for each count of steps, from the fewest, an arc
 * from each of {@link ZAP_ARC_SEEDS} seeds, as long as its steps run, with
 * a first leap's branches, as the kit cuts one of any length with as many
 * steps, up to eight, and one a little longer or shorter swaying a little
 * more or less than the kit's. A later leap draws only the first branch,
 * which the kit cuts the same as a leap's one.
 */
const ZAP_CUTS: readonly (readonly Arc[])[] = Array.from(
  { length: ARC_CUT.mostSteps - ARC_CUT.fewestSteps + 1 },
  (_, fewer) =>
    Array.from({ length: ZAP_ARC_SEEDS }, (_, seed) =>
      cutArc(
        (ARC_CUT.fewestSteps + fewer) * ARC_CUT.stepLength,
        seed,
        ZAP_ARC.firstBranches,
        createArc(),
      ),
    ),
);

/** An arc that runs through no places, laid where a zap has none. */
const NO_ARC = createArc();

/** Returns which leap a zap's arc is on, a time after it struck, in milliseconds: anew every few frames where motion is welcome, the first held where it isn't. */
export function zapLeap(msSince: number, motion: boolean): number {
  return motion ? Math.floor(msSince / ZAP_ARC.leapMs) : 0;
}

/** Returns how strongly a zap's arc shows a time after it struck, in milliseconds: whole, then fading to nothing at its end. */
export function zapStrength(msSince: number): number {
  return (
    1 - shareDone(ZAP_ARC.fadeFromMs, msSince, ZAP_ARC.ms - ZAP_ARC.fadeFromMs)
  );
}

/** Returns the seed a zap's arc is cut from on a leap, from the serial of the event that struck its rock, as the kit's `zapFx()` seeds it. */
export function zapSeed(serial: number, leap: number): number {
  return serial * 31 + leap * 7;
}

/** Returns how many branches a zap's arc has on a leap. */
export function zapBranches(leap: number): number {
  return leap === 0 ? ZAP_ARC.firstBranches : ZAP_ARC.branches;
}

/**
 * Describes a zap's arc to a rock as it struck, written into a record made
 * once: where the pod zapped from, on the field, where the rock lay, how
 * far its rim lay from its middle toward the pod, in field units, how many
 * steps its arc zigzags in, as long as it then ran, and the serial of the
 * event that logged it, which its every leap is seeded by.
 */
export interface ZapStrike {
  readonly pod: Moving;
  readonly rock: Moving;
  rim: number;
  steps: number;
  serial: number;
}

/** Returns a record a zap's arc to a rock is written into. */
export function createZapStrike(): ZapStrike {
  return {
    pod: { x: 0, y: 0 },
    rock: { x: 0, y: 0 },
    rim: 0,
    steps: ARC_CUT.fewestSteps,
    serial: 0,
  };
}

/**
 * Writes a zap's arc to a rock, from its `arced` event on the field, into a
 * record and returns it: where the pod zapped from, back along the arc's
 * way as far as it leapt, where the rock lay, how far its rim lay toward
 * the pod, its outline turned as the rock was, while its slot holds it,
 * as a held hit's spark is thrown from (`rimToward()`), else as far as a
 * rock of its size's, how many steps its arc zigzags in, as long as it
 * then runs, and the event's serial.
 */
export function strikeOf(
  event: Readonly<FieldEvent>,
  field: Pick<FieldView, "rocks" | "torus">,
  into: ZapStrike,
): ZapStrike {
  const { torus } = field;
  const kind = rockKindOf(event);
  const size = rockSizeOf(event);
  const rock = field.rocks[event.slot];
  const rim =
    rock?.kind === kind && rock.size === size
      ? rimToward(rock, Math.atan2(-event.wayY, -event.wayX))
      : ROCK_RADIUS[size];
  into.pod.x = wrap(event.x - event.wayX * event.reach, torus.width);
  into.pod.y = wrap(event.y - event.wayY * event.reach, torus.height);
  into.rock.x = event.x;
  into.rock.y = event.y;
  into.rim = rim;
  into.steps = arcSteps(event.reach - ARC_FROM - rim * ARC_RIM);
  into.serial = event.serial;
  return into;
}

/** Describes where a zap's arc runs on the field, written again into a record made once: from the hull's edge to the rock's rim, its end the short way across the wrap from its start, so it may lie off the field. */
export interface ArcEnds {
  readonly from: Moving;
  readonly to: Moving;
}

/**
 * Writes a zap's arc on a leap, laid between where it runs, into a record
 * and returns it: the one cut from the kit's seed for it, among
 * {@link ZAP_ARC_SEEDS}, in as many steps as it struck in, with as many
 * branches as its leap has.
 */
export function zapArc(
  strike: Readonly<ZapStrike>,
  leap: number,
  ends: Readonly<ArcEnds>,
  into: Arc,
): Arc {
  const cuts = ZAP_CUTS[strike.steps - ARC_CUT.fewestSteps] ?? [];
  const cut = cuts[zapSeed(strike.serial, leap) % ZAP_ARC_SEEDS] ?? NO_ARC;
  placeArc(cut, ends.from, ends.to, into);
  into.branchCount = Math.min(into.branchCount, zapBranches(leap));
  return into;
}

/**
 * Writes where a zap's arc runs, from the hull's edge of a pod at a place to
 * just inside the rim of a rock at another, its rim so far from its middle
 * toward the pod, the short way across the wrap, into a record, and
 * returns whether it runs at all: not where the rock lies so near the pod
 * that the arc would run under {@link LEAST_ARC}.
 */
export function zapEnds(
  pod: Readonly<Place>,
  rock: Readonly<Place>,
  rim: number,
  torus: Torus,
  into: ArcEnds,
): boolean {
  const offX = across(pod.x, rock.x, torus.width);
  const offY = across(pod.y, rock.y, torus.height);
  const apart = Math.hypot(offX, offY);
  const landing = apart - rim * ARC_RIM;
  if (landing - ARC_FROM < LEAST_ARC) return false;
  const wayX = offX / apart;
  const wayY = offY / apart;
  into.from.x = pod.x + wayX * ARC_FROM;
  into.from.y = pod.y + wayY * ARC_FROM;
  into.to.x = pod.x + wayX * landing;
  into.to.y = pod.y + wayY * landing;
  return true;
}

/**
 * The spark where a zap's arc lands, as the kit's `spark()` draws it there:
 * how far its points reach on the first leap, in field units, and how much
 * less on each after it, how far each leap turns it, in radians, its
 * waist, its middle, as a share of its points and of its waist, and its
 * halo, as far as a share of its points and as strong.
 */
export const ARC_SPARK = {
  reach: 0.55,
  shrink: 0.08,
  turn: 0.6,
  pinch: 0.24,
  middle: { share: 0.62, pinch: 0.8 },
  halo: { share: 1.9, strength: 0.8 },
} as const;

/** The frame of the spark where a zap's arc lands, as large as it is on the first leap. */
export const ARC_SPARK_FRAME = "arc-spark";

/** Returns how large the spark where a zap's arc lands is drawn on a leap, as a share of its frame. */
export function arcSparkScale(leap: number): number {
  return (ARC_SPARK.reach - ARC_SPARK.shrink * leap) / ARC_SPARK.reach;
}

/** Returns how far the spark where a zap's arc lands is turned on a leap, in radians. */
export function arcSparkTurn(leap: number): number {
  return ARC_SPARK.turn * leap;
}

/**
 * Writes the halo of the spark where a zap's arc lands on a leap, at a
 * strength, into a record and returns it: round, as far past its points
 * as the kit's.
 */
export function arcSparkHalo(
  leap: number,
  strength: number,
  into: WrittenHalo,
): Halo {
  const reach = ARC_SPARK.reach * arcSparkScale(leap) * ARC_SPARK.halo.share;
  into.along = reach;
  into.across = reach;
  into.ahead = 0;
  into.turn = 0;
  into.strength = ARC_SPARK.halo.strength * strength;
  return into;
}

/**
 * How a zap's arc is stroked, back to front, as the kit's `arcSvg()`: in
 * which tone of the accent's energy, how wide and how opaque, its halo's
 * at the palette's halo strength.
 */
export const ZAP_STROKES: readonly (ArcStroke & {
  readonly tone: keyof Energy;
})[] = [
  { tone: "halo", width: 0.62, least: 0, alpha: 0.2 },
  { tone: "body", width: 0.26, least: 2, alpha: 0.6 },
  { tone: "hot", width: 0.11, least: 1.1, alpha: 1 },
];

/** How far a zap's arc's widest stroke, its halo's, reaches past its line on either side, in field units. */
export const ARC_OVERHANG =
  Math.max(...ZAP_STROKES.map((stroke) => stroke.width)) / 2;

/** How much narrower an arc's branch is stroked than its main line, as a share of its width. */
export const BRANCH_WEIGHT = 0.62;

/** Returns how opaque a stroke of a zap's arc is at a strength, its halo's as the palette lets a halo show. */
export function zapAlpha(
  stroke: (typeof ZAP_STROKES)[number],
  strength: number,
  palette: BeltPalette,
): number {
  const alpha = stroke.alpha * strength;
  return stroke.tone === "halo" ? haloAlpha(alpha, palette) : alpha;
}

/**
 * Writes how far off the copies of an arc past the field's edges lie into
 * a record and returns it: across, `x`, and down, `y`, each 0 where it
 * reaches past no edge that way, and both for its copy at the corner where
 * it reaches past two, by the bounds of its every line, grown by how far
 * its strokes reach past them ({@link ARC_OVERHANG}). An arc starts within
 * its reach of the field and is shorter than half the field's short side,
 * as a zap's are.
 */
export function arcShift(arc: Arc, torus: Torus, into: Moving): Moving {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (let line = -1; line < arc.branchCount; line++) {
    const { at, count } =
      line < 0 ? arc.main : (arc.branches[line] ?? arc.main);
    for (let i = 0; i < count; i++) {
      const { x, y } = at[i] ?? ORIGIN;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const { width, height } = torus;
  const acrossReach = (right - left) / 2 + ARC_OVERHANG;
  const downReach = (bottom - top) / 2 + ARC_OVERHANG;
  into.x = copyShift((left + right) / 2, acrossReach, width) * width;
  into.y = copyShift((top + bottom) / 2, downReach, height) * height;
  return into;
}

/** Returns the frame of the spark where a zap's arc lands: its points in the accent's body and its middle in its hot tone, as the kit's `spark()`. */
function arcSparkArt(palette: BeltPalette, scale: ArtScale): ArtFrame {
  const tones = energyOf(palette.accent, palette);
  const reach = ARC_SPARK.reach * scale.unit;
  const { middle, pinch } = ARC_SPARK;
  return centered(ARC_SPARK_FRAME, [
    polygon(sparkPoints(reach, pinch, 0), { color: tones.body }),
    polygon(sparkPoints(reach * middle.share, pinch * middle.pinch, 0), {
      color: tones.hot,
    }),
  ]);
}

/** Returns the arcs' frames, in a palette at a scale: the spark where a zap's arc lands. */
export function arcFrames(
  palette: BeltPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [arcSparkArt(palette, scale)];
}
