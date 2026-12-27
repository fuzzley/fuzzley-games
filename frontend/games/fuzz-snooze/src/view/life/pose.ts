import type { Face } from "../art/frame_names";

/**
 * Describes how a fuzzball looks and where it is as a frame draws it, in the
 * sky's own measure, before the frame's writer turns it into pixels.
 *
 * One record is written over for each fuzzball, so a frame makes none.
 */
export interface Pose {
  /** Where its middle is, in widths from the sky's left edge. */
  x: number;
  /** The height of its middle, in widths up from the sky's foot. */
  y: number;
  /** How wide it is, as a share of its size. */
  wide: number;
  /** How tall it is, as a share of its size. */
  tall: number;
  /** How far it is turned about its middle, in degrees clockwise. */
  turnDegrees: number;
  /** How opaque it is, from 0 to 1. */
  alpha: number;
  /** How far its fur stands, as a fuzzball's lift, which the frame baked nearest to it shows. */
  lift: number;
  face: Face;
  /** How far to the right its eyes look, in widths. */
  lookAside: number;
  /** How far up its eyes look, in widths. */
  lookUp: number;
}

/** Returns a pose, for {@link standAt} to write. */
export function createPose(): Pose {
  return {
    x: 0,
    y: 0,
    wide: 1,
    tall: 1,
    turnDegrees: 0,
    alpha: 1,
    lift: 0,
    face: "asleep",
    lookAside: 0,
    lookUp: 0,
  };
}

/** Poses a fuzzball at a place, upright at its own size, asleep with its fur at rest, whatever the pose was before. */
export function standAt(pose: Pose, x: number, y: number): void {
  pose.x = x;
  pose.y = y;
  pose.wide = 1;
  pose.tall = 1;
  pose.turnDegrees = 0;
  pose.alpha = 1;
  pose.lift = 0;
  pose.face = "asleep";
  pose.lookAside = 0;
  pose.lookUp = 0;
}
