// The pod's geometry, frame names, tones and motion helpers: Bumble's faceted
// hull and engine mounts, canopy and ring sizes, dash-gauge and flame-flicker
// steps, exhaust puffs, and the hull runs static crawls along.

import { furReach } from "@fz/phaser/fuzzball";
import type { Point } from "@fz/phaser/shapes";
import { FUZZBALL_GRID } from "@fz/style/fuzzball";
import { TURN } from "../../../rules/angles";
import { stepsIn } from "../../../rules/stepper";
import type { BeltPalette } from "../../colors/palette";
import { type Tones, mixTone, tonesOf } from "../../colors/tones";
import { DASH_TRAIL } from "../../effects/flourishes/timing";
import { type Facing, facingOf, polar } from "../rocks/space";
import { MOST_LINE, MOST_MITER } from "../shapes";

/** Describes a flat face of the hull, in field units about the pod's middle, its nose along x. */
export interface HullFacet {
  readonly points: readonly Point[];
  readonly facing: Facing;
  /** Whose ink it takes: the hull's, the accent, or the engines' metal, the field's muted text. */
  readonly part: "hull" | "trim";
}

/** Describes where a flame leaves the hull, pointing back, and how wide it is there, in field units. */
export interface Engine {
  readonly at: Point;
  readonly width: number;
}

/** A corner of a facet: where it lies, and how high it stands. */
type Corner = readonly [x: number, y: number, z: number];

/** The names of the pod's frames but its flame's and its rim's gauge's. */
export const POD_FRAMES = {
  /** Its hull, lit through its normal map, in the rocks' atlas. */
  hull: "pod-hull",
  /** Its canopy's glass, shaded on its far side from the light where its marks show. */
  glass: "pod-glass",
  /** Its canopy's rim with the dash charged, lit toward the light; nothing where its fine marks don't show. */
  rim: "pod-rim",
  /** Its rim as the dash comes charged, a ring wider than the rim, which fades out. */
  flash: "pod-flash",
  /** The glint on its canopy, toward the light, over its pilot; nothing where its fine marks don't show. */
  glint: "pod-glint",
  /** The Shield's wash over the field about it, in the accent, which the scene shows faint. */
  wash: "pod-wash",
  /** The Shield's glass shell about it. */
  shield: "pod-shield",
  /** The dashed ring about it while nothing can touch it. */
  guard: "pod-guard",
  /** Its shape in the hull's ink, which a dash leaves behind it. */
  ghost: "pod-ghost",
  /** The two streaks behind it in a dash; nothing where its fine marks don't show. */
  streaks: "pod-streaks",
} as const;

/** The radius of the pod's canopy, in field units; its middle is the middle the pod turns about. */
export const CANOPY = 0.68;

/** How wide the canopy's rim is, in field units. */
export const RIM = 0.1;

/** How much of the canopy's radius the pilot's fur fills, flat. */
const CANOPY_FILL = 0.8;

/**
 * How wide the pilot is drawn in the canopy, across the fuzzball's grid, in
 * field units, so its fur, flat, fills most of the canopy.
 */
export const PILOT_SIZE = (FUZZBALL_GRID * CANOPY_FILL * CANOPY) / furReach();

/** How far out the Shield's shell and the guard's ring lie, in field units. */
export const POD_RINGS = { shield: 1.64, guard: 1.84 } as const;

/** How many steps the rim's gauge fills in, each a frame of its own. */
export const GAUGE_STEPS = 24;

/** How far behind the pod's middle its engines' bases lie, which the flame's frames are drawn about. */
export const ENGINES_BEHIND = 0.96;

/** The pod's engines, one each side of its tail. */
export const ENGINES: readonly Engine[] = [
  { at: { x: -ENGINES_BEHIND, y: 0.82 }, width: 0.32 },
  { at: { x: -ENGINES_BEHIND, y: -0.82 }, width: 0.32 },
];

/** How each of the flame's frames differs, as it flickers: its length, its width, and how far its tip sways. */
export const FLICKERS = [
  { length: 1, width: 1, sway: 0 },
  { length: 0.8, width: 1.1, sway: 0.07 },
  { length: 1.14, width: 0.92, sway: -0.06 },
] as const;

/** How many frames the flame flickers through. */
export const FLICKER_FRAMES = FLICKERS.length;

/** How long each of the flame's flickers shows, in milliseconds. */
export const FLICKER_MS = 50;

/** How long the rim's flash takes as the dash comes charged, in milliseconds, and how much wider it grows as it fades. */
export const RIM_FLASH = { ms: 300, growth: 0.3 } as const;

/**
 * How strongly the scene shows each of the pod's frames it shows faint as a
 * whole, in each mode where they differ: the Shield's wash, the glint, the
 * dash's streaks, and the guard's ring between its blinks, full in them.
 */
export const POD_ALPHAS = {
  wash: { light: 0.1, dark: 0.14 },
  glint: { light: 1, dark: 0.9 },
  streaks: 0.4,
  guardBetween: 0.3,
} as const;

/** How many of the field's steps each of the flame's flickers shows for, made once. */
const FLICKER_STEPS = stepsIn(FLICKER_MS);

/** How long the flame is past its engine at no thrust, and how much more at full, in field units. */
export const FLAME_LENGTH = { least: 0.4, more: 0.75 } as const;

/** How much of the way to white the flame's bright middle is lifted in each mode. */
const FLAME_MIDDLE = { light: 0.62, dark: 0.82 } as const;

/** How much of the way to white the flame's body is in a dark palette, so it glows there; a light one's is the warning's own. */
const DARK_FLAME_BODY = 0.22;

/**
 * How the exhaust streams for each puff: how far behind an engine a puff is
 * let go, how far it drifts on over its life and how far either side of
 * straight back, in degrees, how wide it is as it is let go and as it fades,
 * in field units, and how strong it starts, fading faster than evenly.
 */
export const PUFF = {
  behind: 0.4,
  drift: 1.5,
  spread: 18,
  from: 0.13,
  to: 0.4,
  alpha: 0.8,
  fade: 1.2,
} as const;

/** How far through a puff's life its color is the flame's body, between its hot start and the field's muted text it fades to. */
const PUFF_BODY_AT = 0.2;

/** How many colors a puff's fade is stepped through, evenly over its life. */
const PUFF_COLORS = 6;

/** How far the dash's streaks run behind the pod's middle, and how far apart, as shares of its width. */
export const STREAKS = { from: -1.1, to: -2.9, apart: 0.42 } as const;

/** How wide the pod is, across its engines, in field units. */
export const POD_WIDTH = 2;

/** How much smaller each of a dash's ghosts is than the one laid after it, as a share of the pod's size. */
const GHOST_SHRINK = 0.08;

/** Returns a facet from its corners, facing as its first three lie. */
function cut(
  corners: readonly [Corner, Corner, Corner, ...Corner[]],
  part: HullFacet["part"] = "hull",
): HullFacet {
  const [a, b, c] = corners;
  return {
    points: corners.map(([x, y]) => ({ x, y })),
    facing: facingOf(
      { x: a[0], y: a[1] },
      a[2],
      { x: b[0], y: b[1] },
      b[2],
      { x: c[0], y: c[1] },
      c[2],
    ),
    part,
  };
}

/** Returns facets with their mirror images across the pod's line, each after the one it mirrors. */
function bothSides(facets: readonly HullFacet[]): readonly HullFacet[] {
  return facets.flatMap((facet) => [
    facet,
    {
      points: facet.points.map(({ x, y }) => ({ x, y: -y })).reverse(),
      facing: { x: facet.facing.x, y: -facet.facing.y, z: facet.facing.z },
      part: facet.part,
    },
  ]);
}

/** Returns a collar: a ring of facets sloping up from a rim to a seat, as a gem's bezel does. */
function collar(
  rim: number,
  seat: number,
  rise: number,
  sides: number,
): readonly HullFacet[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = ((i - 0.5) / sides) * TURN;
    const b = ((i + 0.5) / sides) * TURN;
    const at = (angle: number, radius: number, z: number): Corner => {
      const { x, y } = polar(angle, radius);
      return [x, y, z];
    };
    return cut([
      at(a, rim, 0),
      at(b, rim, 0),
      at(b, seat, rise),
      at(a, seat, rise),
    ]);
  });
}

/** Returns Bumble's facets, back to front: a round collar about the canopy, a short prow, and an engine nacelle each side of its tail. */
function bumble(): readonly HullFacet[] {
  const rim = 0.88;
  const tip: Corner = [1.44, 0, 0];
  const apex: Corner = [0.62, 0, 0.36];
  const ridgeFront: Corner = [-0.42, 0.82, 0.5];
  const ridgeRear: Corner = [-0.86, 0.82, 0.5];
  const shoulder = polar(0.5, rim);
  return [
    ...collar(rim, 0.74, 0.26, 12),
    ...bothSides([cut([tip, [shoulder.x, shoulder.y, 0], apex])]),
    // The nacelles ride on the collar's flanks, clear of the canopy.
    ...bothSides([
      cut(
        [
          [-0.86, 0.68, 0],
          [-0.86, 0.96, 0],
          [-0.96, 1, 0.02],
          [-0.96, 0.64, 0.02],
        ],
        "trim",
      ),
      cut([[-0.42, 1, 0], [-0.86, 1, 0], ridgeRear, ridgeFront]),
      cut([[-0.42, 0.64, 0], ridgeFront, ridgeRear, [-0.86, 0.64, 0]]),
      cut([[-0.1, 0.82, 0], [-0.42, 1, 0], ridgeFront]),
      cut([[-0.1, 0.82, 0], ridgeFront, [-0.42, 0.64, 0]]),
    ]),
  ];
}

/** The hull's facets, back to front, made once. */
export const FACETS: readonly HullFacet[] = bumble();

/** How far the hull's furthest corner lies from its middle, in field units: its prow's tip. */
const HULL_REACH = Math.max(
  ...FACETS.flatMap(({ points }) => points.map(({ x, y }) => Math.hypot(x, y))),
);

/** Describes a run an arc crawling over the hull takes: between the middles of two of its facets, in field units about the pod's middle, its nose along x. */
export interface HullRun {
  readonly from: Point;
  readonly to: Point;
}

/**
 * Which two of the hull's facets an arc crawling over it runs between:
 * their middles further apart than the least and nearer than the most, in
 * field units, with the midpoint clear of the canopy by a margin.
 */
const HULL_RUN = { least: 0.3, most: 0.85, clear: 0.12 } as const;

/** Returns the middle of a facet's corners. */
function middleOf(points: readonly Point[]): Point {
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
  }
  return { x: x / points.length, y: y / points.length };
}

/** Returns the runs the arcs crawling over the hull take, as {@link HULL_RUNS} says. */
function hullRuns(): readonly HullRun[] {
  const middles = FACETS.filter(({ part }) => part === "hull").map(
    ({ points }) => middleOf(points),
  );
  const runs: HullRun[] = [];
  middles.forEach((from, i) => {
    for (const to of middles.slice(i + 1)) {
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      const clear = Math.hypot((from.x + to.x) / 2, (from.y + to.y) / 2);
      if (
        far > HULL_RUN.least &&
        far < HULL_RUN.most &&
        clear > CANOPY + HULL_RUN.clear
      ) {
        runs.push({ from, to });
      }
    }
  });
  return runs.sort(
    (one, other) =>
      Math.atan2(one.from.y, one.from.x) -
      Math.atan2(other.from.y, other.from.x),
  );
}

/**
 * The runs the arcs crawling over the hull at full static take, made once:
 * between the middles of two of the hull's facets, not its trim's, near
 * each other and clear of the canopy, in order of the angle from the pod's
 * middle, so runs taken a share of the list apart lie round the hull.
 */
export const HULL_RUNS: readonly HullRun[] = hullRuns();

/**
 * How far the pod's frames drawn about its middle reach from it, in field
 * units: its hull's prow, its outline at its widest mitred out as far as an
 * outline may reach, or the guard's ring, at its widest, whichever is
 * further.
 */
export const POD_REACH = Math.max(
  HULL_REACH + MOST_MITER * MOST_LINE,
  POD_RINGS.guard + MOST_LINE / 2,
);

/** How far the dash's streaks reach from the pod's middle, in field units. */
export const STREAKS_REACH =
  Math.hypot(STREAKS.to, STREAKS.apart * POD_WIDTH) + MOST_LINE / 2;

/** How far the flame's frames reach from its engines' bases, at its longest, widest and most swayed. */
export const FLAME_REACH = Math.hypot(
  (FLAME_LENGTH.least + FLAME_LENGTH.more) *
    Math.max(...FLICKERS.map(({ length }) => length)),
  Math.max(...ENGINES.map(({ at }) => Math.abs(at.y))) +
    Math.max(...ENGINES.map(({ width }) => width)) +
    Math.max(...FLICKERS.map(({ sway }) => Math.abs(sway))),
);

/** The names of the rim's gauge's frames, made once, so finding one makes nothing. */
export const GAUGE_FRAMES: readonly string[] = Array.from(
  { length: GAUGE_STEPS + 1 },
  (_, step) => `pod-gauge-${String(step)}`,
);

// Made once, so finding a frame's name makes nothing.
const FLAME_FRAMES: readonly string[] = FLICKERS.map(
  (_, flicker) => `pod-flame-${String(flicker)}`,
);

/**
 * Returns the name of the rim's gauge's frame for a dash recharged a share
 * of the way, from 0 to 1, the share rounded down to its steps.
 */
export function gaugeFrame(share: number): string {
  const step = Math.floor(Math.min(1, Math.max(0, share)) * GAUGE_STEPS);
  return GAUGE_FRAMES[step] ?? `pod-gauge-${String(GAUGE_STEPS)}`;
}

/**
 * Returns the name of the flame's frame as it flickers, by a count that
 * goes on through its frames, round and round.
 */
export function flameFrame(flicker: number): string {
  const at = ((flicker % FLICKER_FRAMES) + FLICKER_FRAMES) % FLICKER_FRAMES;
  return FLAME_FRAMES[at] ?? "pod-flame-0";
}

/**
 * Returns which of the flame's flickers shows at a step of the field, by
 * the field's steps, so it holds still as the field does; its first where
 * motion isn't welcome.
 */
export function flameFlickerAt(steps: number, motion: boolean): number {
  return motion ? Math.floor(steps / FLICKER_STEPS) % FLICKER_FRAMES : 0;
}

/**
 * Returns how strongly the rim's flash shows a time after the dash came
 * charged, in milliseconds: all of it as it comes, fading to none.
 */
export function rimFlashAlpha(msSince: number): number {
  if (msSince < 0 || msSince >= RIM_FLASH.ms) return 0;
  return 1 - msSince / RIM_FLASH.ms;
}

/**
 * Returns how much larger the rim's flash is drawn a time after the dash
 * came charged, in milliseconds, than its frame: growing as it fades, where
 * motion is welcome.
 */
export function rimFlashScale(msSince: number, motion: boolean): number {
  if (!motion) return 1;
  return 1 + RIM_FLASH.growth * (1 - rimFlashAlpha(msSince));
}

/**
 * Returns how large a dash's ghost is drawn, by its count from where the
 * dash started, as a share of the pod's size: each smaller the further
 * back it lies, so the trail tapers.
 */
export function ghostScale(index: number): number {
  return 1 - (DASH_TRAIL - index) * GHOST_SHRINK;
}

/**
 * Returns how long the flame is drawn at a thrust from 0 to 1, as a share of
 * its frame's: a little at none, all of it at full.
 */
export function flameShare(thrust: number): number {
  const full = FLAME_LENGTH.least + FLAME_LENGTH.more;
  return (FLAME_LENGTH.least + FLAME_LENGTH.more * thrust) / full;
}

/** Describes the colors a pod is drawn in, in a palette. */
export interface PodTones {
  /** Its hull's tones, of the accent, which its marks are drawn in; its facets are its ink, lit. */
  readonly hull: Tones;
  /** Its engines' metal: the field's muted text. */
  readonly trim: number;
  /** Its canopy's glass, behind the pilot, near the field's own color, so every pilot's ink reads on it. */
  readonly glass: number;
  /**
   * The glass's far side from the light, which the fur reaches over, lightly
   * tinted in a light palette so every pilot's ink keeps 3:1 contrast on it.
   */
  readonly glassShade: number;
  /** The rim, charged. */
  readonly rim: number;
  /** The rim where the light catches it, charged, and the part of its gauge charged. */
  readonly rimLit: number;
  /** The part of the rim's gauge yet to charge. */
  readonly rimDim: number;
  /** The flame's body. */
  readonly flame: number;
  /** The flame's bright middle. */
  readonly flameMiddle: number;
}

/** Returns the colors a pod is drawn in, in a palette. */
export function podTones(palette: BeltPalette): PodTones {
  const light = palette.mode === "light";
  const hull = tonesOf(palette.accent, {
    mode: palette.mode,
    field: palette.field,
    text: palette.shot,
  });
  return {
    hull,
    trim: palette.muted,
    glass: mixTone(palette.field, palette.accent, light ? 0.14 : 0.08),
    glassShade: mixTone(palette.field, palette.accent, light ? 0.22 : 0.2),
    rim: light ? hull.deep : hull.shade,
    rimLit: light ? hull.ink : hull.lit,
    rimDim: mixTone(palette.accent, palette.field, light ? 0.62 : 0.66),
    flame: light
      ? palette.flame
      : mixTone(palette.flame, 0xffffff, DARK_FLAME_BODY),
    flameMiddle: mixTone(palette.flame, 0xffffff, FLAME_MIDDLE[palette.mode]),
  };
}

/**
 * Returns the colors a puff of exhaust fades through over its life, evenly
 * spaced: from the flame's hot middle to its body by a fifth of the way,
 * then on to the field's muted text.
 */
export function puffColors(palette: BeltPalette): readonly number[] {
  const { flame } = podTones(palette);
  const hot =
    palette.mode === "light"
      ? mixTone(palette.flame, palette.shot, 0.45)
      : mixTone(palette.flame, 0xffffff, FLAME_MIDDLE.dark);
  return Array.from({ length: PUFF_COLORS }, (_, i) => {
    const at = i / (PUFF_COLORS - 1);
    return at <= PUFF_BODY_AT
      ? mixTone(hot, flame, at / PUFF_BODY_AT)
      : mixTone(flame, palette.muted, (at - PUFF_BODY_AT) / (1 - PUFF_BODY_AT));
  });
}

/** Returns how strongly a puff of exhaust shows a share through its life. */
export function puffAlpha(share: number): number {
  return PUFF.alpha * (1 - share) ** PUFF.fade;
}

/** Returns how wide a puff of exhaust is a share through its life, its radius in field units. */
export function puffRadius(share: number): number {
  return PUFF.from + (PUFF.to - PUFF.from) * share;
}
