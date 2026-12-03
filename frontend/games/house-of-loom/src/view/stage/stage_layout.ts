// The stage fitted to the room the page leaves it on the canvas, and every
// place on it, as the design's screen lays them out: the stage a square of
// whole device pixels, the fuzzball standing on it at 80% or in a room at
// 42%, each of a room's spots, the fuzzball's button and the round buttons
// at its corners. The scene draws by it in device pixels, and the shell
// places its buttons by it in CSS pixels.

import { type Viewport, cssRectOf, roomInside } from "@fz/phaser/layout";
import type { Area } from "@fz/phaser/shapes";
import { keysOf, recordOf } from "@fz/core/records";
import type { Place } from "../../rules/game/game";
import type { At } from "../moment/moment";
import { ROOM_SIDE, SPOT_BOXES } from "../art/room/plan";
import {
  CORNERS,
  type Corner,
  type CornerButton,
  type FuzzballPlacing,
  type OnStage,
  type StageLayout,
} from "./stage_view";

/** The place the stage shows, of the player's: the dressing room, the fuzzball on its stage, or a room being decorated, the fuzzball standing small in it. */
export type StagePlace = Extract<Place["kind"], "dressingRoom" | "room">;

/** How the fuzzball is set on the dressing room's stage, as the design's ON_STAGE sets it: its scale, the ground it is scaled about, and how far below that its middle stands, standing or seated. */
export const ON_STAGE = {
  scale: 0.8,
  ground: 124,
  standing: 4,
  seated: -8,
} as const;

/** How the fuzzball stands in a room being decorated, as the design's IN_ROOM sets it: its scale, and how far below the stage's ground. */
export const IN_ROOM = { scale: 0.42, drop: 38 } as const;

/** The side of the stage in each of the design's mocks, in CSS pixels: a phone's and a wide window's. */
export const MOCK_STAGES = { phone: 330, wide: 576 } as const;

/** The radius each of the design's mocks draws a corner button at, in CSS pixels. */
const CORNER_RADII = { phone: 20, wide: 24 } as const;

/** How far a corner button's edge keeps from the stage's edges, in CSS pixels. */
const CORNER_GAP_CSS_PX = 12;

/** The sides of the stage each corner button stands against: its left or its right, and its top or its foot. */
const CORNER_SIDES = {
  undo: { left: true, top: true },
  surprise: { left: false, top: true },
  restart: { left: true, top: false },
  house: { left: false, top: false },
} as const satisfies Readonly<
  Record<Corner, { readonly left: boolean; readonly top: boolean }>
>;

/** The least side a button's tap box is grown to, in CSS pixels: a finger's tap, as @fz/style's `--fz-tap-target` is. */
export const FINGER_CSS_PX = 44;

/** The least box a tap on the fuzzball lands in on each place's stage, in the stage's units from its middle, which the view's `fuzzballDrop()` grows over its fur. */
const FUZZBALL_BOXES = {
  dressingRoom: { x: -96, y: -56, width: 192, height: 192 },
  room: { x: -60, y: 52, width: 120, height: 120 },
} as const satisfies Readonly<Record<StagePlace, Area>>;

/** How round the stage's corners are, in CSS pixels at the scale of a unit to a pixel. */
const ROUNDING = 30;

/** How much of the stage's scale its rounding gives way to as the stage grows, so a large stage's corners round a little more in pixels and a little less in units. */
const ROUNDING_GIVES = 0.9;

/** Returns the place a stage shows for what stands on it: a room being decorated, or the dressing room for a look on its backdrop. */
export function placeOf(on: OnStage): StagePlace {
  return on.kind === "room" ? "room" : "dressingRoom";
}

/**
 * Returns where the stage and everything on it lie on a canvas: the
 * largest square the room inside the chrome holds, its side and its edges
 * on whole device pixels, centered, an odd pixel spare going to its right
 * and its foot, and its places as the design's screen sets them on a stage
 * of that side.
 */
export function stageLayout(room: Viewport, place: StagePlace): StageLayout {
  const { pixelRatio } = room;
  const inside = roomInside(room);
  const side = Math.max(1, Math.floor(Math.min(inside.width, inside.height)));
  const stage = {
    x: inside.x + Math.floor((inside.width - side) / 2),
    y: inside.y + Math.floor((inside.height - side) / 2),
    width: side,
    height: side,
  };
  const css = cssRectOf(stage, pixelRatio);
  const perUnit = css.width / ROOM_SIDE;
  const rounding = ROUNDING / Math.max(1, perUnit * ROUNDING_GIVES);
  const inUnits = (area: Area): Area => ({
    x: css.x + css.width / 2 + area.x * perUnit,
    y: css.y + css.height / 2 + area.y * perUnit,
    width: area.width * perUnit,
    height: area.height * perUnit,
  });
  return {
    stage,
    unit: side / ROOM_SIDE,
    css,
    pixelRatio,
    rounding,
    roundingCss: rounding * perUnit,
    fuzzball: fuzzballPlacing(place),
    fuzzballBox: inUnits(FUZZBALL_BOXES[place]),
    spots:
      place === "room"
        ? recordOf(keysOf(SPOT_BOXES), (spot) => inUnits(SPOT_BOXES[spot]))
        : undefined,
    corners: recordOf(CORNERS, (corner) =>
      cornerButton(corner, stage, pixelRatio),
    ),
  };
}

/**
 * Returns a place on the canvas, in CSS pixels, in the fuzzball's units: as
 * the design's toDoll() turns a tile's middle into the place a thing put on
 * flies from.
 */
export function fuzzballPoint(
  layout: StageLayout,
  cssX: number,
  cssY: number,
  seated: boolean,
): At {
  const { css, fuzzball } = layout;
  const perUnit = css.width / ROOM_SIDE;
  const placing = seated ? fuzzball.seated : fuzzball.standing;
  return [
    ((cssX - css.x - css.width / 2) / perUnit - placing.x) / placing.scale,
    ((cssY - css.y - css.height / 2) / perUnit - placing.y) / placing.scale,
  ];
}

/** Returns where a point in the fuzzball's units lies on the canvas, in CSS pixels, standing or seated: as `fuzzballPoint()` turns back. */
export function fuzzballCssPoint(
  layout: StageLayout,
  [x, y]: At,
  seated: boolean,
): At {
  const { css, fuzzball } = layout;
  const perUnit = css.width / ROOM_SIDE;
  const placing = seated ? fuzzball.seated : fuzzball.standing;
  return [
    css.x + css.width / 2 + (placing.x + x * placing.scale) * perUnit,
    css.y + css.height / 2 + (placing.y + y * placing.scale) * perUnit,
  ];
}

/** Describes how the fuzzball is set on a place's stage: its scale about the stage's ground, and how far below that ground it is dropped. */
export interface FuzzballGround {
  readonly scale: number;
  readonly drop: number;
}

/** Returns how the fuzzball is set on a place's stage: at 80% on the dressing room's ground, or at 42% dropped below it in a room, as the design's stageSvg() sets it. */
export function fuzzballGround(place: StagePlace): FuzzballGround {
  return place === "room" ? IN_ROOM : { scale: ON_STAGE.scale, drop: 0 };
}

/** Returns where the fuzzball's middle stands in a place, standing and seated, as the design's stageSvg() sets it about its ground. */
function fuzzballPlacing(place: StagePlace): FuzzballPlacing {
  const { scale, drop } = fuzzballGround(place);
  const at = (below: number): number =>
    ON_STAGE.ground + drop + scale * (below - ON_STAGE.ground);
  return {
    standing: { x: 0, y: at(ON_STAGE.standing), scale },
    seated: { x: 0, y: at(ON_STAGE.seated), scale },
  };
}

/**
 * Returns a corner button of a stage, in CSS pixels, its middle on whole
 * device pixels: drawn at the wide mock's radius on a stage nearer its side
 * than the phone's, at the phone's on one nearer that.
 *
 * The design picks the radius by the window's shape, which the game has no
 * name for; the stage's side, halfway between the mocks', is this layout's
 * own cut, and gives each shape the layout check takes its mock's radius.
 */
function cornerButton(
  corner: Corner,
  stage: Area,
  pixelRatio: number,
): CornerButton {
  const sideCss = stage.width / pixelRatio;
  const radius =
    sideCss * 2 >= MOCK_STAGES.phone + MOCK_STAGES.wide
      ? CORNER_RADII.wide
      : CORNER_RADII.phone;
  const inset = (radius + CORNER_GAP_CSS_PX) * pixelRatio;
  const { left, top } = CORNER_SIDES[corner];
  const x =
    Math.round(left ? stage.x + inset : stage.x + stage.width - inset) /
    pixelRatio;
  const y =
    Math.round(top ? stage.y + inset : stage.y + stage.height - inset) /
    pixelRatio;
  const side = Math.max(FINGER_CSS_PX, radius * 2);
  return {
    x,
    y,
    radius,
    box: { x: x - side / 2, y: y - side / 2, width: side, height: side },
  };
}
