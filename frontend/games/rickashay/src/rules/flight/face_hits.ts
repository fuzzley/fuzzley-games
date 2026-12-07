// Ray-to-face intersection and deterministic face ordering for `cast()`.

import { AT_ONCE, COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import { EYE } from "../tuning";
import type { Face, FaceOwner, Facing } from "./faces";

/** What {@link meetsAt} returns for a face a fuzzball never meets. */
export const MISSED = Number.POSITIVE_INFINITY;

/**
 * How far past its ends, and behind its line, a face is still met: a
 * hair, so a face and the one it joins meet with no gap between them,
 * however a flight's sums round, and a fuzzball a hair past a face it
 * turned off can't fly through it.
 */
export const OVERLAP = AT_ONCE;

/** The floor's line, a radius up, as {@link meetsAt} meets it: made once, so a cast makes nothing. */
const FLOOR_LINE = { line: RADIUS, facing: 1, from: 0, to: COLUMNS } as const;

/**
 * Returns how far a fuzzball's middle flies, from a place along a heading,
 * to meet a face, or {@link MISSED}: 0 for one it touches already.
 *
 * A face is met only flying into it, and only from its front or a hair
 * behind, as {@link OVERLAP} says; but the side walls, the ceiling and the
 * floor are met from anywhere beyond them, so no fuzzball leaves the field.
 */
export function meetsAt(
  face: Face,
  x: number,
  y: number,
  dx: number,
  dy: number,
): number {
  switch (face.kind) {
    case "flat": {
      const bounds = face.owner.kind !== "brick";
      return face.along === "across"
        ? meetsLine(y, dy, x, dx, face, bounds)
        : meetsLine(x, dx, y, dy, face, bounds);
    }
    case "floor":
      return meetsLine(y, dy, x, dx, FLOOR_LINE, true);
    case "slant": {
      const { facingX, facingY } = face;
      const toward = facingX * dx + facingY * dy;
      if (!(toward < 0)) {
        return MISSED;
      }
      // Its line is facingX × x + facingY × y = facingX × c, in front of it
      // the greater.
      const t = (facingX * face.c - (facingX * x + facingY * y)) / toward;
      return withinEnds(t, x, dx, face);
    }
    case "bar":
      // Met only coming down onto it.
      return dy < 0 ? withinEnds((face.line - y) / dy, x, dx, face) : MISSED;
    case "eye":
      return meetsEye(face, x, y, dx, dy);
  }
}

/**
 * Returns how far a fuzzball flies before its middle crosses into a
 * portal's eye, or {@link MISSED}: at once where it is in the eye already,
 * but never where it only grazes the eye's edge or corner, or lies no more
 * than {@link OVERLAP} inside its far edge and is leaving, so a middle a
 * rounding inside it is not taken as it leaves.
 */
function meetsEye(
  { x: middleX, y: middleY }: { readonly x: number; readonly y: number },
  x: number,
  y: number,
  dx: number,
  dy: number,
): number {
  const enter = Math.max(
    entersBand(x - middleX, dx),
    entersBand(y - middleY, dy),
    0,
  );
  const leave = Math.min(
    leavesBand(x - middleX, dx),
    leavesBand(y - middleY, dy),
  );
  return leave - enter > OVERLAP ? enter : MISSED;
}

/**
 * Returns how far a fuzzball's middle flies, from `offset` off an eye's
 * middle one way and at `speed` that way, to come into the band the eye
 * spans that way: −∞ for one in it and flying along it, and ∞ for one
 * flying along it outside it or on its edge.
 */
function entersBand(offset: number, speed: number): number {
  const half = EYE / 2;
  if (speed > 0) {
    return (-half - offset) / speed;
  }
  if (speed < 0) {
    return (half - offset) / speed;
  }
  return offset > -half && offset < half
    ? Number.NEGATIVE_INFINITY
    : Number.POSITIVE_INFINITY;
}

/**
 * Returns how far a fuzzball's middle flies, as {@link entersBand} has it,
 * to leave the band an eye spans: ∞ for one flying along it, which never
 * leaves it, or never comes into it, as `entersBand()` says.
 */
function leavesBand(offset: number, speed: number): number {
  const half = EYE / 2;
  if (speed > 0) {
    return (half - offset) / speed;
  }
  if (speed < 0) {
    return (-half - offset) / speed;
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * Returns how far a fuzzball flies to meet a flat, its place and heading
 * given across the flat and along it, or {@link MISSED}: only a fuzzball
 * flying into it meets it, at its line, between its ends.
 */
function meetsLine(
  across: number,
  acrossD: number,
  along: number,
  alongD: number,
  {
    line,
    facing,
    from,
    to,
  }: {
    readonly line: number;
    readonly facing: Facing;
    readonly from: number;
    readonly to: number;
  },
  bounds: boolean,
): number {
  if (!(acrossD * facing < 0)) {
    return MISSED;
  }
  const t = (line - across) / acrossD;
  if (bounds) {
    return t > 0 ? t : 0;
  }
  return withinEnds(t, along, alongD, { from, to });
}

/**
 * Returns how far a fuzzball flies to meet a face whose line it meets `t`
 * along its heading, or {@link MISSED}: it touches one it lies a hair
 * behind at once, and meets one only between its ends, as far along the
 * face as `along` and `alongD` say, its place and speed that way.
 */
function withinEnds(
  t: number,
  along: number,
  alongD: number,
  { from, to }: { readonly from: number; readonly to: number },
): number {
  if (t < -OVERLAP) {
    return MISSED;
  }
  const flown = t > 0 ? t : 0;
  const at = along + alongD * flown;
  return at >= from - OVERLAP && at <= to + OVERLAP ? flown : MISSED;
}

/**
 * Returns where a face is listed among those met at one moment, the lowest
 * first: the left wall, the right wall, the ceiling and the floor, then
 * each brick's faces by its wall cell, floor up and then left to right, and
 * a brick's own by kind and the way they face. No two faces of a field
 * share a place.
 */
export function faceOrder(face: Face): number {
  switch (face.kind) {
    case "flat":
      return (
        ownerOrder(face.owner) * 16 +
        (face.along === "up" ? 2 : 0) +
        (face.facing > 0 ? 1 : 0)
      );
    case "floor":
      return 3 * 16;
    case "slant":
      return (
        ownerOrder(face.owner) * 16 +
        4 +
        (face.facingX > 0 ? 1 : 0) +
        (face.facingY > 0 ? 2 : 0)
      );
    case "bar":
      return ownerOrder(face.owner) * 16 + 8;
    case "eye":
      return ownerOrder(face.owner) * 16;
  }
}

/** Returns where what a face belongs to is listed: the left wall, the right wall, the ceiling, then each brick by its wall cell. */
function ownerOrder(owner: FaceOwner): number {
  switch (owner.kind) {
    case "wall":
      return owner.side === "left" ? 0 : 1;
    case "ceiling":
      return 2;
    case "brick":
      return 4 + owner.cell;
  }
}
