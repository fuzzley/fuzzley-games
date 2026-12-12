// Where a tap or a tile dragged onto the stage lands on the fuzzball
// (C21): the whole fuzzball takes the drop, as the design has it, so a
// drop lands on the fuzzball's button, which grows to take in the fur that
// at Frizzy reaches about a quarter past the layout's box, so a tap there
// lands too, or anywhere else on the fur. Each is worked out once for a
// look, as reading the fur's paths is too slow for every move of a drag.

import type { Area } from "@fz/phaser/shapes";
import type { Look } from "../../rules/look/look";
import {
  type Fur,
  type Tuft,
  furOf,
  pressedBy,
  tuftPath,
} from "../art/doll_cuts";
import { hatPress } from "../stage/fur_art";
import { fuzzballCssPoint, fuzzballPoint } from "../stage/stage_layout";
import type { StageLayout } from "../stage/stage_view";

/** How far either side of a tuft's farthest point a point is taken as lying toward it, in degrees: a little more than the gap between a cut's round tufts. */
const TUFT_SPAN = 20;

/** Returns the angle of a point from the fuzzball's middle, in degrees clockwise from straight up, as the doll's `polar()` turns. */
function angleOf(x: number, y: number): number {
  return (Math.atan2(x, -y) * 180) / Math.PI;
}

/** Returns how far apart two angles are, in degrees, the short way round. */
function apart(a: number, b: number): number {
  const turn = Math.abs(a - b) % 360;
  return turn > 180 ? 360 - turn : turn;
}

/** Describes how far a tuft reaches from the fuzzball's middle at most, in the doll's units, its stroke's half-width with it, and the angle it reaches farthest at. */
interface TuftReach {
  readonly reach: number;
  readonly angle: number;
}

/**
 * Returns how far a tuft reaches from the fuzzball's middle, read off the
 * points of its path as `tuftPath()` draws it unswayed, so the drop keeps
 * to the doll as it is drawn.
 *
 * A curve's bend point bounds it, so a bowed strand reaches a little past
 * what is drawn, never short of it; a dot's step, the one relative one,
 * lies by the middle and counts for nothing.
 */
function reachOf(tuft: Tuft, radius: number): TuftReach {
  const { d, width } = tuftPath(tuft, radius, 0);
  const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let far: readonly [number, number] = [0, 0];
  for (let at = 0; at + 1 < numbers.length; at += 2) {
    const point = [numbers[at] ?? 0, numbers[at + 1] ?? 0] as const;
    if (Math.hypot(...point) > Math.hypot(...far)) far = point;
  }
  return { reach: Math.hypot(...far) + width / 2, angle: angleOf(...far) };
}

/**
 * Returns how far a fur reaches from the fuzzball's middle toward an
 * angle, in degrees clockwise from straight up, in the doll's units, its
 * tufts read once: as far as the farthest tuft standing near that way, or
 * the disc's edge where none does.
 *
 * It is never short of what is drawn, and a little past it where a tuft
 * leans or curls back in.
 */
export function furReach({ tufts, radius }: Fur): (angle: number) => number {
  const tips = tufts.map((tuft) => reachOf(tuft, radius));
  return (angle) =>
    tips.reduce(
      (reach, tip) =>
        apart(tip.angle, angle) <= TUFT_SPAN
          ? Math.max(reach, tip.reach)
          : reach,
      radius,
    );
}

/** Returns whether a point lies in an area, its edges in. */
function inArea(
  { x, y, width, height }: Area,
  px: number,
  py: number,
): boolean {
  return px >= x && px <= x + width && py >= y && py <= y + height;
}

/**
 * Returns the box the fuzzball's button covers for a look and its fur, in
 * CSS pixels from the stage's canvas's corner: the layout's, grown to take
 * in the fur drawn about the fuzzball, which reaches past it as its static
 * charges, read off each tuft's farthest point at rest, standing or seated.
 *
 * A tuft a hat presses flat lies under the hat and is left out, so the
 * button keeps to the fur the stage shows.
 */
function fuzzballTapBox(
  layout: StageLayout,
  look: Look,
  { tufts, radius }: Fur,
): Area {
  const press = hatPress(look, false);
  let [left, top, right, bottom] = [-radius, -radius, radius, radius];
  for (const tuft of tufts) {
    if (press !== undefined && pressedBy(tuft, [press]) !== tuft) continue;
    const { reach, angle } = reachOf(tuft, radius);
    const turn = (angle * Math.PI) / 180;
    const [x, y] = [reach * Math.sin(turn), -reach * Math.cos(turn)];
    [left, top] = [Math.min(left, x), Math.min(top, y)];
    [right, bottom] = [Math.max(right, x), Math.max(bottom, y)];
  }
  const seated = look.seat !== undefined;
  const [furLeft, furTop] = fuzzballCssPoint(layout, [left, top], seated);
  const [furRight, furBottom] = fuzzballCssPoint(
    layout,
    [right, bottom],
    seated,
  );
  const { x, y, width, height } = layout.fuzzballBox;
  const [boxLeft, boxTop] = [Math.min(x, furLeft), Math.min(y, furTop)];
  return {
    x: boxLeft,
    y: boxTop,
    width: Math.max(x + width, furRight) - boxLeft,
    height: Math.max(y + height, furBottom) - boxTop,
  };
}

/** Describes where the fuzzball a look dresses takes a tap and a drop on a stage, worked out once for the look. */
export interface FuzzballDrop {
  /** The box the fuzzball's button covers, in CSS pixels from the stage's canvas's corner. */
  readonly box: Area;
  /** Returns whether a thing dropped at a point of the stage, in CSS pixels from the canvas's corner, lands on the fuzzball: on its button, as a tap does, or on the fur drawn about it, which reaches past the button's corners as its static charges. */
  readonly takes: (cssX: number, cssY: number) => boolean;
}

/** Returns where the fuzzball a look dresses takes a tap and a drop on a stage, its fur read once. */
export function fuzzballDrop(layout: StageLayout, look: Look): FuzzballDrop {
  const fur = furOf(look.cut, look.charge);
  const box = fuzzballTapBox(layout, look, fur);
  const reach = furReach(fur);
  const seated = look.seat !== undefined;
  return {
    box,
    takes: (cssX, cssY) => {
      if (inArea(box, cssX, cssY)) return true;
      const [x, y] = fuzzballPoint(layout, cssX, cssY, seated);
      return Math.hypot(x, y) <= reach(angleOf(x, y));
    },
  };
}
