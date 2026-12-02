// Where each part of the stage is laid at a frame, as the design's
// stageSvg() and dollSvg() lay them: the stage about its middle at its
// unit; the fuzzball about its own middle, where it stands or sits; its
// body moved, leaning, scaled and squashed about its foot as a moment moves
// it; its fur about its middle, never turned; each thing it wears shifted
// about the middle of its drawing's view; each clinger about its place in
// the fur; each spark moved round it; each room thing about its middle, or
// the top or the foot of its spot; its shadow on its ground; and the line
// a new dye soaks up the fur to, level across the stage.
// Each pose is written into a record the scene keeps, so laying out a frame
// makes none.

import { itemAt } from "@fz/core/records";
import type { SpotId } from "../../rules/catalog/spots";
import type { ClingSpot } from "../../rules/look/look";
import { RADIUS } from "../art/doll";
import type { View } from "../art/drawing";
import { SPOT_BOXES } from "../art/room/plan";
import { SPARK_PLACES } from "../art/sparks";
import { radians } from "../moment/dressing/places";
import type { PartFrame, Pivot } from "../moment/moment";
import { SHADOWS, shadowScale } from "./stage_parts";
import { ON_STAGE } from "./stage_layout";
import type { StageLayout } from "./stage_view";

/** Describes how a part is laid at a frame: where the point it is placed by stands, its turn in degrees clockwise, its scale across and down, and how much of it shows. */
export interface PartPose {
  x: number;
  y: number;
  turn: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
}

/** How far past the fuzzball a soaking look's edge is drawn, in its units, so the edge's ends lie far outside what the fur reaches however the body is laid. */
const FAR = 1000;

/** Returns a record for a part's pose, laid as it is drawn. */
export function poseRecord(): PartPose {
  return { x: 0, y: 0, turn: 0, scaleX: 1, scaleY: 1, alpha: 1 };
}

/** Writes a pose into a record, and returns it. */
function lay(
  into: PartPose,
  x: number,
  y: number,
  turn: number,
  scaleX: number,
  scaleY: number,
  alpha: number,
): PartPose {
  into.x = x;
  into.y = y;
  into.turn = turn;
  into.scaleX = scaleX;
  into.scaleY = scaleY;
  into.alpha = alpha;
  return into;
}

/** Returns how far across a frame scales the body as it stands it, its width its widen over the square root of its squash, so it keeps its size. */
function standAcross(body: Readonly<PartFrame>): number {
  return (body.scale * body.widen) / Math.sqrt(body.squash);
}

/** Returns how far down a frame scales the body as it stands it. */
function standDown(body: Readonly<PartFrame>): number {
  return body.scale * body.squash;
}

/** Writes where the stage lies on the canvas: its middle, in device pixels, and the device pixels a unit of it is. */
export function stagePose(layout: StageLayout, into: PartPose): PartPose {
  const { stage, unit } = layout;
  return lay(
    into,
    stage.x + stage.width / 2,
    stage.y + stage.height / 2,
    0,
    unit,
    unit,
    1,
  );
}

/** Writes where the fuzzball's middle stands on the canvas, standing or seated, in device pixels, and the device pixels a unit of it is. */
export function dollPose(
  layout: StageLayout,
  seated: boolean,
  into: PartPose,
): PartPose {
  const { stage, unit, fuzzball } = layout;
  const placing = seated ? fuzzball.seated : fuzzball.standing;
  const scale = unit * placing.scale;
  return lay(
    into,
    stage.x + stage.width / 2 + placing.x * unit,
    stage.y + stage.height / 2 + placing.y * unit,
    0,
    scale,
    scale,
    1,
  );
}

/**
 * Writes where the fuzzball's body is laid on the canvas, standing or
 * seated, as a frame moves it: moved across and down, leaning, scaled, and
 * squashed about its foot, its width its widen over the square root of its
 * squash, so it keeps its size, as the design's dollSvg() stands it; and
 * faded.
 */
export function bodyPose(
  layout: StageLayout,
  seated: boolean,
  body: Readonly<PartFrame>,
  into: PartPose,
): PartPose {
  dollPose(layout, seated, into);
  const unit = into.scaleX;
  const reach = RADIUS * standDown(body);
  const turn = radians(body.turn);
  return lay(
    into,
    into.x + unit * (body.x + reach * Math.sin(turn)),
    into.y + unit * (RADIUS + body.y - reach * Math.cos(turn)),
    body.turn,
    unit * standAcross(body),
    unit * standDown(body),
    1 - body.fade,
  );
}

/** Writes where a part is laid that a frame shifts about a point of it, in its frame's units: the point moved across and down, and the part turned, scaled, widened, squashed and faded about it. */
export function shiftedPose(
  x: number,
  y: number,
  shift: Readonly<PartFrame>,
  into: PartPose,
): PartPose {
  return lay(
    into,
    x + shift.x,
    y + shift.y,
    shift.turn,
    shift.scale * shift.widen,
    shift.scale * shift.squash,
    1 - shift.fade,
  );
}

/** Writes where the fur is laid in the body as a frame moves it, about the fuzzball's middle: its turn the way its tufts sway, which its painting draws, so the fur itself is never turned. */
export function furPose(fur: Readonly<PartFrame>, into: PartPose): PartPose {
  shiftedPose(0, 0, fur, into);
  into.turn = 0;
  return into;
}

/** Writes where a clinger is laid in the body: about its own middle, at its place in the fur, turned as it sticks, at the size clingers are drawn at, as a frame shifts it. */
export function clungPose(
  spot: ClingSpot,
  shift: Readonly<PartFrame>,
  size: number,
  into: PartPose,
): PartPose {
  const angle = radians(spot.at);
  const reach = spot.out * RADIUS;
  shiftedPose(reach * Math.sin(angle), -reach * Math.cos(angle), shift, into);
  into.turn += spot.turn;
  into.scaleX *= size;
  into.scaleY *= size;
  return into;
}

/** Writes where a spark about the fuzzball is laid in the body: moved round the fuzzball's middle some degrees from its place, as sparks() turns them to flicker, but never turned itself, and as strong as given. */
export function sparkPose(
  index: number,
  turn: number,
  strength: number,
  into: PartPose,
): PartPose {
  const [x, y] = itemAt(SPARK_PLACES, index);
  const angle = radians(turn);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return lay(into, x * cos - y * sin, x * sin + y * cos, 0, 1, 1, strength);
}

/** Returns how far down a room thing's drawing the point it turns and scales about lies, in the room's units: its view's middle, or the top or the foot of its spot. */
export function pivotOf(spot: SpotId, about: Pivot, view: View): number {
  const box = SPOT_BOXES[spot];
  switch (about) {
    case "middle":
      return view[1];
    case "top":
      return box.y;
    case "bottom":
      return box.y + box.height;
  }
}

/** Writes where the fuzzball's shadow is laid, about its own middle, in the fuzzball's units: on its ground below wherever the body has moved across, smaller the higher the body rises. */
export function shadowPose(
  body: Readonly<PartFrame>,
  seated: boolean,
  into: PartPose,
): PartPose {
  const below = seated
    ? SHADOWS.seated.y - ON_STAGE.seated
    : SHADOWS.standing.y - ON_STAGE.standing;
  const scale = shadowScale(-body.y);
  return lay(into, body.x, below, 0, scale, scale, 1);
}

/**
 * Returns the path, in the fur's own units, of what of it lies below a
 * height in the fuzzball's units, as the design's wipe clips the look a
 * new dye or pattern soaks up as: the edge level across the stage, however
 * the frame leans, squashes and moves the body, and moves the fur in it.
 */
export function soakClip(
  fromY: number,
  body: Readonly<PartFrame>,
  fur: Readonly<PartFrame>,
): string {
  const corners = [
    [-FAR, fromY],
    [FAR, fromY],
    [FAR, fromY + FAR],
    [-FAR, fromY + FAR],
  ] as const;
  const across = standAcross(body);
  const down = standDown(body);
  const turn = radians(body.turn);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const points = corners.map(([x, y]) => {
    const dx = x - body.x;
    const dy = y - (RADIUS + body.y);
    const inBodyX = (dx * cos + dy * sin) / across;
    const inBodyY = (-dx * sin + dy * cos) / down + RADIUS;
    return `${String((inBodyX - fur.x) / (fur.scale * fur.widen))} ${String((inBodyY - fur.y) / (fur.scale * fur.squash))}`;
  });
  return `M${points.join(" L")} Z`;
}
