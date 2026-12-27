// How what flies between you and the flock is written into the frame: your
// sparks on their way up, and the flock's yawns on theirs down.

import { lerp } from "@fz/core/math";
import type { CellFit } from "@fz/phaser/layout";
import type { Moving } from "../../rules/field/moving";
import type { Yawn } from "../../rules/hazards/yawns";
import { STEP_MS } from "../../rules/stepper";
import type { Spark } from "../../rules/you/you";
import type { SpriteFrame } from "../art/frame_names";
import { type Moment, countedUp } from "../life/moment";
import { swungAt } from "../life/swing";
import { addSprite } from "./draws";
import type { Drawn } from "./drawn";
import type { SpriteDraw } from "./frame";

/** Adds a spark to those a frame draws, between its last place and its place. */
export function addSpark(
  sparks: Drawn<SpriteDraw>,
  layout: CellFit,
  spark: Readonly<Spark>,
  moment: Moment,
): void {
  const draw = addMoving(sparks, layout, "spark", spark, moment);
  draw.scaleX = moment.feel.sparkScale;
  draw.scaleY = moment.feel.sparkScale;
}

/** Adds a yawn to those a frame draws, between its last place and its place, wobbling: wider as it is shorter, and back. */
export function addYawn(
  yawns: Drawn<SpriteDraw>,
  layout: CellFit,
  yawn: Readonly<Yawn>,
  moment: Moment,
): void {
  const { yawnWobble, yawnWobbleMs } = moment.feel;
  const driftedMs = countedUp(yawn.steps, moment) * STEP_MS;
  const wobble = yawnWobble * swungAt(driftedMs, yawnWobbleMs);
  const draw = addMoving(yawns, layout, "yawn", yawn, moment);
  draw.scaleX = 1 + wobble;
  draw.scaleY = 1 - wobble;
}

/** Adds a thing that moves to a list a frame draws, between its last place and its place, and returns it at its frame's own size. */
function addMoving(
  sprites: Drawn<SpriteDraw>,
  layout: CellFit,
  frame: SpriteFrame,
  { x, y, lastX, lastY }: Readonly<Moving>,
  { share }: Moment,
): SpriteDraw {
  return addSprite(
    sprites,
    layout,
    frame,
    lerp(lastX, x, share),
    lerp(lastY, y, share),
  );
}
