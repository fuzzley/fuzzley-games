// Shared palette roles, scale sweeps and geometry checks for a wall game's art
// specs, building on `@fz/phaser/testing/pure`.

import {
  type Area,
  type ArtScale,
  type DrawCommand,
  type Point,
  inset,
} from "@fz/phaser/shapes";
import { billionths, pointInBillionths } from "@fz/phaser/testing/pure";
import { type PaletteRoles, wallPalette } from "../view/palette";

/**
 * The roles wall-game art specs draw in, each a color no other role takes:
 * Classic felt's roles, but with Soft pastel's page so specs tell page and
 * field apart. Held to `@fz/style` in `art_frames.spec.ts` so art specs don't
 * compile a stylesheet on every run.
 */
export const ART_ROLES: PaletteRoles = {
  field: "#ffffff",
  fieldLine: "#e2e5e9",
  fieldText: "#1b1f24",
  fieldMuted: "#5d6672",
  page: "#f4f1fb",
  accent: "#2f7d4f",
  danger: "#c62828",
  warning: "#a84b06",
};

/** The shared light wall palette built from {@link ART_ROLES}. */
export const ART_PALETTE = wallPalette(ART_ROLES, "light");

/**
 * The pixel ratios wall-game art is checked across: 1x, 125% zoom, 1.5x, 2x,
 * 2.625x and 3x dense displays.
 */
export const PIXEL_RATIOS: readonly number[] = [1, 1.25, 1.5, 2, 2.625, 3];

/** The default scale wall-game art specs draw at: 31 CSS px per unit at 2x (in full detail). */
export const ART_SCALE: ArtScale = { unit: 62, pixelRatio: 2 };

/**
 * Returns every whole unit scale from 24 CSS pixels (the layout check's floor)
 * to 128 device pixels (the atlas's cap) at `pixelRatio`.
 */
export function scalesAt(pixelRatio: number): readonly ArtScale[] {
  const least = Math.ceil(24 * pixelRatio);
  return Array.from({ length: 128 - least + 1 }, (_, i) => ({
    unit: least + i,
    pixelRatio,
  }));
}

/**
 * Returns every whole unit scale from 30 CSS pixels (the `detailed()` floor)
 * to 128 device pixels (the atlas's cap) at `pixelRatio`.
 */
export function detailedScalesAt(pixelRatio: number): readonly ArtScale[] {
  const least = Math.ceil(30 * pixelRatio);
  return Array.from({ length: 128 - least + 1 }, (_, i) => ({
    unit: least + i,
    pixelRatio,
  }));
}

/** Returns an area with each coordinate rounded to a billionth of a pixel. */
export function areaInBillionths(area: Area): Area {
  return {
    x: billionths(area.x),
    y: billionths(area.y),
    width: billionths(area.width),
    height: billionths(area.height),
  };
}

/**
 * Returns how far `point` lies outside a clockwise convex `outline` (on a
 * canvas whose y runs down): positive outside, zero on the edge, negative
 * inside by distance to the nearest edge. Zero-length edges from repeated
 * consecutive vertices are ignored.
 */
export function pastOutline(point: Point, outline: readonly Point[]): number {
  return Math.max(
    ...outline.flatMap((from, i) => {
      const to = outline[(i + 1) % outline.length] ?? from;
      const across = to.x - from.x;
      const down = to.y - from.y;
      const length = Math.hypot(across, down);
      return length === 0
        ? []
        : [((point.x - from.x) * down - (point.y - from.y) * across) / length];
    }),
  );
}

/**
 * Returns how far `point` lies past the edge of a rounded rectangle: positive
 * outside, zero on the edge, negative inside by distance to the nearest edge.
 */
export function pastRoundRect(
  point: Point,
  area: Area,
  radius: number,
): number {
  const inner = inset(area, radius);
  const across = Math.max(inner.x - point.x, point.x - inner.x - inner.width);
  const down = Math.max(inner.y - point.y, point.y - inner.y - inner.height);
  const outside = Math.hypot(Math.max(across, 0), Math.max(down, 0));
  return outside + Math.min(Math.max(across, down), 0) - radius;
}

/**
 * Returns how far `command` reaches past a rounded rectangle, at most:
 * positive where it may paint outside, zero or negative where it stays inside.
 */
export function reachPastRoundRect(
  command: DrawCommand,
  area: Area,
  radius: number,
): number {
  const past = (point: Point): number => pastRoundRect(point, area, radius);
  const furthest = (points: readonly Point[]): number =>
    Math.max(...points.map(past));
  switch (command.kind) {
    case "rect":
    case "roundRect": {
      const corner = command.kind === "roundRect" ? command.radius : 0;
      const { x, y, width, height } = inset(command, corner);
      return (
        furthest([
          { x, y },
          { x: x + width, y },
          { x, y: y + height },
          { x: x + width, y: y + height },
        ]) + corner
      );
    }
    case "circle":
      return past(command) + command.radius;
    case "ring":
      return past(command) + command.radius + command.width / 2;
    case "line":
      return furthest([command.from, command.to]) + command.width / 2;
    case "polyline":
      return furthest(command.points) + command.width / 2;
    case "polygon":
      return furthest(command.points);
  }
}

/**
 * Returns the 8 vertices of a rectangle from `from` to `to` with each corner
 * cut at 45° by `cut` along each side, clockwise from the top of the left
 * edge, rounded to a billionth.
 */
export function octagon(from: Point, to: Point, cut: number): readonly Point[] {
  return [
    { x: from.x, y: from.y + cut },
    { x: from.x + cut, y: from.y },
    { x: to.x - cut, y: from.y },
    { x: to.x, y: from.y + cut },
    { x: to.x, y: to.y - cut },
    { x: to.x - cut, y: to.y },
    { x: from.x + cut, y: to.y },
    { x: from.x, y: to.y - cut },
  ].map(pointInBillionths);
}
