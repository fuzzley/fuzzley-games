// The pod's baked frames: its lit hull for the rocks' atlas, its canopy glass,
// dash-gauge rim, glint, Shield shell, guard ring, flickering engine flames,
// dash ghost and streaks.

import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  arcPoints,
  bandAlong,
  centered,
  circle,
  placed,
  polygon,
  ring,
  stroke,
} from "@fz/phaser/shapes";
import { FUZZBALL_GRID } from "@fz/style/fuzzball";
import { TURN } from "../../../rules/angles";
import type { BeltPalette } from "../../colors/palette";
import { type LitFrame, type Painted, flat, litFrame } from "../rocks/rock_art";
import { polar } from "../rocks/space";
import { dashedRing, outlineWidth, outward } from "../shapes";
import {
  CANOPY,
  ENGINES,
  ENGINES_BEHIND,
  type Engine,
  FACETS,
  FLAME_LENGTH,
  FLICKERS,
  GAUGE_FRAMES,
  GAUGE_STEPS,
  PILOT_SIZE,
  POD_FRAMES,
  POD_RINGS,
  POD_WIDTH,
  type PodTones,
  RIM,
  STREAKS,
  flameFrame,
  podTones,
} from "./pod_shape";

/** How many dashes the guard's ring is cut in, and the share of each the dash takes. */
const GUARD_DASHES = { count: 18, dash: 0.56 } as const;

/** How long the flame's bright middle is, and how wide, as shares of the flame's. */
const FLAME_CORE = { length: 0.58, width: 0.5, sway: 0.6 } as const;

/**
 * Where the glass's shade lies: the far side of its disc from the light,
 * from a turn round from the way to the light to another, back along a
 * second disc as wide, set toward the light by a share of its radius.
 */
const SHADE = {
  from: 0.229,
  to: 0.771,
  backFrom: 0.729,
  backTo: 0.271,
  off: 0.26,
} as const;

/** How far either side of the way to the light the ready rim's lit arc runs, in turns. */
const RIM_LIT = 0.16;

/** How far the glass's glint runs, along a circle a share of the canopy's radius, before and after the way to the light, and where its dot is, in radians. */
const GLINT = { reach: 0.72, from: -0.36, to: 0.22, dot: 0.52 } as const;

/** How much wider the rim's flash is than the rim. */
const FLASH_WIDTH = 2.5;

/** How far in from the shell its inner ring and its glint lie, in field units, and where the glint runs and its dot is, in radians from the way to the light. */
const SHELL = {
  inner: 0.15,
  glint: 0.36,
  from: -0.3,
  to: 0.16,
  dot: 0.34,
} as const;

/** How strong the shell's inner ring is, and its glint. */
const SHELL_ALPHA = { inner: 0.6, glint: 0.85 } as const;

/** The widths of the pod's lines, in field units, and the fewest CSS pixels each is. */
const LINES = {
  rim: { units: RIM, least: 1.2 },
  glint: { units: 0.085, least: 1.3 },
  glintDot: { units: 0.05, least: 0.7 },
  shell: { units: 0.13, least: 1.6 },
  shellInner: { units: 0.04, least: 1 },
  shellGlint: { units: 0.1, least: 1.4 },
  shellDot: { units: 0.06, least: 0.8 },
  guard: { units: 0.11, least: 1.3 },
  streak: { units: 0.05, least: 1 },
} as const;

/** How wide the rim is, in CSS pixels, where the pod's fine marks don't show. */
const SMALL_RIM = 1;

/** How much wider the glass is, in CSS pixels, where the pod's fine marks don't show, as its rim is left off once the dash is charged. */
const SMALL_GLASS = 0.3;

/** How far each facet is grown past its edges, in device pixels, so no seam shows between two. */
const SEAM_PX = 0.5;

/** Returns the way to a palette's light across the field, in radians, which the pod's glints keep to. */
function towardLight(palette: BeltPalette): number {
  const { way } = palette.rockLight;
  return Math.atan2(way.y, way.x);
}

/** Returns a line's width at a scale, in device pixels: its field units', or its fewest CSS pixels where that is wider. */
function widthAt(
  line: { readonly units: number; readonly least: number },
  scale: ArtScale,
): number {
  return Math.max(line.least * scale.pixelRatio, line.units * scale.unit);
}

/**
 * Describes the canopy as drawn at a scale: the glass's radius, and the
 * rim's width and how far out its middle lies, in device pixels.
 */
interface Canopy {
  readonly glass: number;
  readonly rim: number;
  readonly rimAt: number;
}

/**
 * Returns the canopy as drawn at a scale: where the pod's fine marks don't
 * show, its glass a little wider and its rim a CSS pixel inside it, so the
 * rim can't close the gap between the pilot and the hull.
 */
function canopyAt(scale: ArtScale, fine: boolean): Canopy {
  const glass =
    CANOPY * scale.unit + (fine ? 0 : SMALL_GLASS * scale.pixelRatio);
  const rim = fine ? widthAt(LINES.rim, scale) : SMALL_RIM * scale.pixelRatio;
  return { glass, rim, rimAt: fine ? glass : glass - rim / 2 };
}

/**
 * Returns how far the pilot's fur may reach from its middle, on the
 * fuzzball's grid, as the canopy holds it: inside the rim where the pod's
 * fine marks show; else inside the glass, which shows no rim once the dash
 * is charged, and the gauge's thin ring over the fur's tips while it
 * recharges.
 */
export function canopyWithin(scale: ArtScale, fine: boolean): number {
  const { glass, rim } = canopyAt(scale, fine);
  const within = fine ? glass - rim / 2 : glass;
  return within / ((PILOT_SIZE * scale.unit) / FUZZBALL_GRID);
}

/** Returns the hull's facets at a scale, each grown past its edges by a seam, in its ink. */
function hullPainting(
  palette: BeltPalette,
  scale: ArtScale,
): readonly Painted[] {
  const outline = outlineWidth(scale);
  const ink = { hull: palette.accent, trim: palette.muted };
  const at = (points: readonly Point[]): readonly Point[] =>
    placed(points, scale.unit);
  return [
    ...flat([
      ...FACETS.map(({ points }) =>
        polygon(outward(at(points), outline), { color: palette.outline }),
      ),
      circle(ORIGIN, (CANOPY + RIM / 2) * scale.unit + outline, {
        color: palette.outline,
      }),
    ]),
    ...FACETS.map(({ points, facing, part }) => ({
      command: polygon(outward(at(points), SEAM_PX), { color: ink[part] }),
      facing,
    })),
  ];
}

/**
 * Returns the pod's hull, in its inks and as its normal map, for the rocks'
 * atlas, which lights it as it lights them: outlined in the field's color,
 * each facet in the accent's ink, or the engines' metal, facing its way.
 */
export function podHullFrame(palette: BeltPalette, scale: ArtScale): LitFrame {
  return litFrame(POD_FRAMES.hull, hullPainting(palette, scale));
}

/** Returns the canopy's glass about the pod's middle, shaded on its far side from the light where the pod's fine marks show. */
function glassCommands(
  palette: BeltPalette,
  tones: PodTones,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  const { glass } = canopyAt(scale, fine);
  const disc = circle(ORIGIN, glass, { color: tones.glass });
  if (!fine) return [disc];
  const light = towardLight(palette);
  const off = polar(light, glass * SHADE.off);
  const shade = [
    ...arcPoints(
      ORIGIN,
      glass,
      light + TURN * SHADE.from,
      light + TURN * SHADE.to,
    ),
    ...arcPoints(
      off,
      glass,
      light + TURN * SHADE.backFrom,
      light + TURN * SHADE.backTo,
    ),
  ];
  return [disc, polygon(shade, { color: tones.glassShade })];
}

/** Returns the rim's gauge with the dash recharged a number of its steps: dim all round, lit clockwise from the top. */
function gaugeCommands(
  step: number,
  tones: PodTones,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  const { rim, rimAt } = canopyAt(scale, fine);
  const dim = ring(ORIGIN, rimAt, { color: tones.rimDim, width: rim });
  if (step === 0) return [dim];
  const top = -TURN / 4;
  return [
    dim,
    polygon(
      bandAlong(
        arcPoints(ORIGIN, rimAt, top, top + (TURN * step) / GAUGE_STEPS),
        rim,
      ),
      {
        color: tones.rimLit,
      },
    ),
  ];
}

/** Returns the rim with the dash charged, lit toward the light, or nothing where the pod's fine marks don't show. */
function rimCommands(
  palette: BeltPalette,
  tones: PodTones,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  if (!fine) return [];
  const { rim, rimAt } = canopyAt(scale, fine);
  const light = towardLight(palette);
  return [
    ring(ORIGIN, rimAt, { color: tones.rim, width: rim }),
    polygon(
      bandAlong(
        arcPoints(
          ORIGIN,
          rimAt,
          light - TURN * RIM_LIT,
          light + TURN * RIM_LIT,
        ),
        rim,
      ),
      { color: tones.rimLit },
    ),
  ];
}

/** Returns the glass's glint, toward the light, or nothing where the pod's fine marks don't show. */
function glintCommands(
  palette: BeltPalette,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  if (!fine) return [];
  const { glass } = canopyAt(scale, fine);
  const light = towardLight(palette);
  const reach = glass * GLINT.reach;
  const style = { color: palette.glint, width: widthAt(LINES.glint, scale) };
  return [
    ...stroke(
      arcPoints(ORIGIN, reach, light + GLINT.from, light + GLINT.to),
      style,
    ),
    circle(polar(light + GLINT.dot, reach), widthAt(LINES.glintDot, scale), {
      color: palette.glint,
    }),
  ];
}

/** Returns the Shield's glass shell: a ring in the hull's ink, and, where the pod's fine marks show, a lit ring inside it and a glint toward the light. */
function shieldCommands(
  palette: BeltPalette,
  tones: PodTones,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  const shell = POD_RINGS.shield * scale.unit;
  const outer = ring(ORIGIN, shell, {
    color: tones.hull.ink,
    width: widthAt(LINES.shell, scale),
  });
  if (!fine) return [outer];
  const light = towardLight(palette);
  const glintAt = shell - SHELL.glint * scale.unit;
  const glint = palette.mode === "light" ? tones.hull.ink : palette.glint;
  return [
    outer,
    ring(ORIGIN, shell - SHELL.inner * scale.unit, {
      color: tones.hull.lit,
      width: widthAt(LINES.shellInner, scale),
      alpha: SHELL_ALPHA.inner,
    }),
    polygon(
      bandAlong(
        arcPoints(ORIGIN, glintAt, light + SHELL.from, light + SHELL.to),
        widthAt(LINES.shellGlint, scale),
      ),
      { color: glint, alpha: SHELL_ALPHA.glint },
    ),
    circle(polar(light + SHELL.dot, glintAt), widthAt(LINES.shellDot, scale), {
      color: glint,
      alpha: SHELL_ALPHA.glint,
    }),
  ];
}

/** Returns a flame's outline behind an engine, in field units about the engines' bases: a teardrop from its base to its tip. */
function flameOutline(
  engine: Engine,
  length: number,
  width: number,
  sway: number,
): readonly Point[] {
  const half = (engine.width * width) / 2;
  const pieces = 9;
  const near: Point[] = [];
  const far: Point[] = [];
  for (let i = 0; i <= pieces; i++) {
    const t = i / pieces;
    const wide = half * (1 - t) ** 0.7 * (1 + 0.6 * t);
    const x = engine.at.x + ENGINES_BEHIND - length * t;
    const y = engine.at.y + sway * t * t;
    near.push({ x, y: y - wide });
    far.unshift({ x, y: y + wide });
  }
  return [...near, ...far];
}

/** Returns the flame at full thrust in one of its flickers, behind each engine, about the engines' bases: its body, then its bright middle. */
function flameCommands(
  flicker: (typeof FLICKERS)[number],
  tones: PodTones,
  scale: ArtScale,
): readonly DrawCommand[] {
  const length = (FLAME_LENGTH.least + FLAME_LENGTH.more) * flicker.length;
  return ENGINES.flatMap((engine) => [
    polygon(
      placed(
        flameOutline(engine, length, flicker.width, flicker.sway),
        scale.unit,
      ),
      {
        color: tones.flame,
      },
    ),
    polygon(
      placed(
        flameOutline(
          { at: engine.at, width: engine.width * FLAME_CORE.width },
          length * FLAME_CORE.length,
          flicker.width,
          flicker.sway * FLAME_CORE.sway,
        ),
        scale.unit,
      ),
      { color: tones.flameMiddle },
    ),
  ]);
}

/** Returns the pod's shape in the hull's ink, its facets and its canopy as one, which a dash leaves behind it. */
function ghostCommands(
  tones: PodTones,
  scale: ArtScale,
): readonly DrawCommand[] {
  return [
    ...FACETS.map(({ points }) =>
      polygon(outward(placed(points, scale.unit), SEAM_PX), {
        color: tones.hull.ink,
      }),
    ),
    circle(ORIGIN, (CANOPY + RIM / 2) * scale.unit, { color: tones.hull.ink }),
  ];
}

/** Returns the two streaks behind the pod in a dash, or nothing where its fine marks don't show. */
function streakCommands(
  tones: PodTones,
  scale: ArtScale,
  fine: boolean,
): readonly DrawCommand[] {
  if (!fine) return [];
  const style = { color: tones.hull.lit, width: widthAt(LINES.streak, scale) };
  return [-1, 1].flatMap((side) => {
    const y = side * STREAKS.apart * POD_WIDTH * scale.unit;
    return stroke(
      [
        { x: STREAKS.from * scale.unit, y },
        { x: STREAKS.to * scale.unit, y },
      ],
      style,
    );
  });
}

/**
 * Returns the pod's frames for the field's atlas, drawn in a palette at a
 * scale, its fine marks only where the field keeps them: its glass, its
 * rim charged and its gauge at each step, its flash, its glint, the
 * Shield's wash and shell, the guard's ring, its flame as it flickers, its
 * ghost and its streaks. Its hull is the rocks' atlas's
 * (`podHullFrame()`), lit.
 */
export function podFrames(
  palette: BeltPalette,
  scale: ArtScale,
  fine: boolean,
): readonly ArtFrame[] {
  const tones = podTones(palette);
  const { rim, rimAt } = canopyAt(scale, fine);
  const guard = POD_RINGS.guard * scale.unit;
  const around = (TURN * guard) / GUARD_DASHES.count;
  return [
    centered(POD_FRAMES.glass, glassCommands(palette, tones, scale, fine)),
    centered(POD_FRAMES.rim, rimCommands(palette, tones, scale, fine)),
    ...GAUGE_FRAMES.map((name, step) =>
      centered(name, gaugeCommands(step, tones, scale, fine)),
    ),
    centered(POD_FRAMES.flash, [
      ring(ORIGIN, rimAt, { color: tones.rimLit, width: rim * FLASH_WIDTH }),
    ]),
    centered(POD_FRAMES.glint, glintCommands(palette, scale, fine)),
    centered(POD_FRAMES.wash, [
      circle(ORIGIN, POD_RINGS.shield * scale.unit, { color: palette.accent }),
    ]),
    centered(POD_FRAMES.shield, shieldCommands(palette, tones, scale, fine)),
    centered(
      POD_FRAMES.guard,
      dashedRing(
        guard,
        {
          dash: around * GUARD_DASHES.dash,
          gap: around * (1 - GUARD_DASHES.dash),
        },
        { color: tones.hull.ink, width: widthAt(LINES.guard, scale) },
      ),
    ),
    ...FLICKERS.map((flicker, i) =>
      centered(flameFrame(i), flameCommands(flicker, tones, scale)),
    ),
    centered(POD_FRAMES.ghost, ghostCommands(tones, scale)),
    centered(POD_FRAMES.streaks, streakCommands(tones, scale, fine)),
  ];
}
