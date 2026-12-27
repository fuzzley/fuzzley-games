// How the frame's writers put a thing on the sky into the frame: its place,
// its size and its turn in the canvas's device pixels, by where the layout
// has the sky.

import type { CellFit } from "@fz/phaser/layout";
import { FACES, type SpriteFrame, bodyFrameOf } from "../art/frame_names";
import type { Fuzzball } from "../art/fuzzballs";
import type { Pose } from "../life/pose";
import type { Drawn } from "./drawn";
import type { FuzzballDraw, SpriteDraw } from "./frame";
import { acrossOf, downOf } from "./layout";

/** How many radians a degree is. */
const RADIANS = Math.PI / 180;

/** Adds a fuzzball to those a frame draws, as it is posed, over every one added before it. */
export function addFuzzball(
  fuzzballs: Drawn<FuzzballDraw>,
  layout: CellFit,
  fuzzball: Fuzzball,
  pose: Readonly<Pose>,
): void {
  const { cell } = layout;
  const depth = fuzzballs.count;
  const draw = fuzzballs.add();
  draw.x = acrossOf(layout, pose.x);
  draw.y = downOf(layout, pose.y);
  draw.scaleX = pose.wide;
  draw.scaleY = pose.tall;
  draw.turn = pose.turnDegrees * RADIANS;
  draw.alpha = pose.alpha;
  draw.depth = depth;
  draw.body = bodyFrameOf(fuzzball, pose.lift);
  draw.eyes = FACES[pose.face];
  draw.lookX = pose.lookAside * cell;
  draw.lookY = -pose.lookUp * cell;
}

/** Adds a sprite to a list a frame draws, its middle at a place on the sky, and returns it, upright, whole and at its frame's own size, for its writer to change. */
export function addSprite(
  sprites: Drawn<SpriteDraw>,
  layout: CellFit,
  frame: SpriteFrame,
  x: number,
  y: number,
): SpriteDraw {
  const draw = sprites.add();
  draw.frame = frame;
  draw.x = acrossOf(layout, x);
  draw.y = downOf(layout, y);
  draw.scaleX = 1;
  draw.scaleY = 1;
  draw.turn = 0;
  draw.alpha = 1;
  return draw;
}
