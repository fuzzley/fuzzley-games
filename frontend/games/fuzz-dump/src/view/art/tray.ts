// The tray's parts: its lanes, lit and not, its rails, the static that
// climbs them and the knobs on their tops, its floor and its dashed rim,
// each a frame in the art's palette. A lane, a rail and a rail's static are
// a square long, for the scene to lay end to end down their length; the
// floor and the rim are whole. An empty rail is thinner than its static,
// which fills the rail's room beside the tray, so the static's top stands
// out against the board, where the rail's color and the static's lie too
// close to tell apart.

import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  circle,
  polygon,
  rect,
  widthOf,
} from "@fz/phaser/shapes";
import { COLUMNS } from "../../rules/tray/tray";
import type { ArtPalette } from "../colors/art_palette";
import { TRAY_PARTS, type TrayPart } from "./frame_names";

/**
 * Says how large each part of the tray is, in squares, as the design draws
 * it, but for an empty rail, thinner than its static, and the floor, as
 * thick as an empty rail.
 */
const TRAY_SIZES = {
  /** An empty rail's width, and the floor's height. */
  rail: 0.1,
  /** How far a rail's static stands out past the empty rail, each side. */
  fillPast: 0.03,
  /** The knob on each rail's top, across. */
  knob: 0.3,
  /** How far each rail stands above the rim. */
  rise: 1.1,
  /** The rim's line, high. */
  rim: 0.04,
  /** Each of the rim's dashes, long. */
  dash: 0.12,
  /** The gap after each of the rim's dashes. */
  gap: 0.2,
} as const;

/**
 * How strong a rail's static shows while the meter fills, as the design's
 * page draws it, so the rails show full only once a shake is ready.
 */
export const FILLING_STATIC_ALPHA = 0.8;

/** How many points the round top of a rail's static is drawn with. */
const ROUND_TOP_POINTS = 16;

/** Describes how large each part of the tray is at a scale, in whole device pixels. */
export interface TrayLook {
  /** An empty rail's width, centered in the rail's room, and the floor's height. */
  readonly rail: number;
  /** A rail's static's width, and the room each rail takes beside the tray, which its static fills. */
  readonly fill: number;
  /** The round top of a rail's static, high: half its width, rounded up. */
  readonly fillTop: number;
  /** The knob on each rail's top, across, its middle on the middle of the rail's top. */
  readonly knob: number;
  /** How far each rail stands above the rim. */
  readonly rise: number;
  /** The rim's line, high. */
  readonly rim: number;
}

/**
 * Returns how large each part of the tray is at a scale whose unit is a
 * square, in whole device pixels, a CSS pixel at least, for the layout to
 * make room for and the scene to set each frame by.
 */
export function trayLookOf(scale: ArtScale): TrayLook {
  const rail = widthOf(TRAY_SIZES.rail, scale);
  const fill = rail + 2 * widthOf(TRAY_SIZES.fillPast, scale);
  return {
    rail,
    fill,
    fillTop: Math.ceil(fill / 2),
    knob: widthOf(TRAY_SIZES.knob, scale),
    rise: Math.round(TRAY_SIZES.rise * scale.unit),
    rim: widthOf(TRAY_SIZES.rim, scale),
  };
}

/**
 * Returns the frame of the tray's lane a column shows, lit or not, or null
 * for a column that shows the board: every column is lit under the clump,
 * and every other column, from the second, is a lane.
 */
export function laneFrame(
  column: number,
  lit: boolean,
): Extract<TrayPart, "lane" | "lane-lit"> | null {
  if (lit) return "lane-lit";
  return column % 2 === 1 ? "lane" : null;
}

/** Returns a frame of a width and a height filled in a color. */
function filled(
  name: TrayPart,
  width: number,
  height: number,
  color: number,
): ArtFrame {
  return {
    name,
    width,
    height,
    commands: [rect({ x: 0, y: 0, width, height }, { color })],
  };
}

/** Returns a disc as wide as its frame, in a color. */
function disc(name: TrayPart, width: number, color: number): ArtFrame {
  const radius = width / 2;
  return {
    name,
    width,
    height: width,
    commands: [circle({ x: radius, y: radius }, radius, { color })],
  };
}

/** Returns the round top of a rail's static, a half disc as wide as it, its flat side at the frame's foot. */
function roundTop(
  name: TrayPart,
  { fill, fillTop: height }: TrayLook,
  color: number,
): ArtFrame {
  const radius = fill / 2;
  const points: Point[] = Array.from(
    { length: ROUND_TOP_POINTS + 1 },
    (_, i) => {
      const angle = (Math.PI * i) / ROUND_TOP_POINTS;
      return {
        x: radius - radius * Math.cos(angle),
        y: height - radius * Math.sin(angle),
      };
    },
  );
  return { name, width: fill, height, commands: [polygon(points, { color })] };
}

/** Returns the rim's dashes, as long as the tray is wide, the first at its left, each whole. */
function rimDashes(
  width: number,
  height: number,
  scale: ArtScale,
  color: number,
): readonly DrawCommand[] {
  const dash = widthOf(TRAY_SIZES.dash, scale);
  const step = (TRAY_SIZES.dash + TRAY_SIZES.gap) * scale.unit;
  return Array.from({ length: Math.floor((width - dash) / step) + 1 }, (_, i) =>
    rect({ x: Math.round(i * step), y: 0, width: dash, height }, { color }),
  );
}

/** Returns each part of the tray in a palette at a scale, in the order of {@link TRAY_PARTS}. */
export function trayFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const look = trayLookOf(scale);
  const square = scale.unit;
  const across = COLUMNS * square;
  const partOf = (part: TrayPart): ArtFrame => {
    switch (part) {
      case "lane":
        return filled(part, square, square, palette.lane);
      case "lane-lit":
        return filled(part, square, square, palette.laneLit);
      case "rail":
        return filled(part, look.rail, square, palette.edge);
      case "rail-fill":
        return filled(part, look.fill, square, palette.static);
      case "rail-fill-end":
        return roundTop(part, look, palette.static);
      case "rail-knob":
        return disc(part, look.knob, palette.edge);
      case "rail-knob-full":
        return disc(part, look.knob, palette.static);
      case "floor":
        return filled(part, across + 2 * look.fill, look.rail, palette.edge);
      case "rim":
        return {
          name: part,
          width: across,
          height: look.rim,
          commands: rimDashes(across, look.rim, scale, palette.edge),
        };
    }
  };
  return TRAY_PARTS.map(partOf);
}
