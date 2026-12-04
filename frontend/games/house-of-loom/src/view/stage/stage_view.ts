// What the scene draws at rest, handed to it whole and replaced whole as
// anything on it changes: what stands on the stage, the palette, whether
// the player asks for less motion, and where the stage lies.

import type { Area } from "@fz/phaser/shapes";
import type { RoomId } from "../../rules/catalog/rooms";
import type { SpotId } from "../../rules/catalog/spots";
import type { Decor, House } from "../../rules/house/decor";
import { decorBehind } from "../../rules/house/room_backdrop";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";

/** Describes what stands on the stage: a look on its backdrop, or in the room of the house it names, or the fuzzball standing small in a room being decorated. */
export type OnStage =
  | { readonly kind: "look"; readonly look: Look; readonly house: House }
  | {
      readonly kind: "room";
      readonly room: RoomId;
      readonly decor: Decor;
      readonly look: Look;
    };

/** Returns the room the stage shows behind the fuzzball: the one being decorated, or the one a look stands in, or null where a backdrop shows. */
export function decorOnStage(on: OnStage): Decor | null {
  return on.kind === "room" ? on.decor : decorBehind(on.look, on.house);
}

/** Every button at a corner of the stage, each named for what it does: Undo at its top left, Surprise me at its top right, Restart at its foot's left and House, which opens the house card, at its foot's right. */
export const CORNERS = [
  "undo",
  "surprise",
  "restart",
  "house",
] as const satisfies readonly string[];

/** A button at a corner of the stage, such as "undo". */
export type Corner = (typeof CORNERS)[number];

/** Describes where a drawing in the design's units stands on the stage: its origin, in the stage's units from the stage's middle, y down, and how many of the stage's units one of its own is. */
export interface Placing {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

/** Describes where the fuzzball's middle stands on the stage: standing on its ground, or sitting on a seat, which lifts it. */
export interface FuzzballPlacing {
  readonly standing: Placing;
  readonly seated: Placing;
}

/** Describes a round button at a corner of the stage, in CSS pixels: its middle, the radius it is drawn at, and the box a tap on it lands in, the button's own where it is drawn larger than a finger needs. */
export interface CornerButton {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly box: Area;
}

/** Describes where the stage lies on the canvas. */
export interface StageLayout {
  /** The stage's square, in device pixels, its edges on whole pixels. */
  readonly stage: Area;
  /** How many device pixels one of the design's units is, the scale a drawing is placed at. */
  readonly unit: number;
  /** The stage's square, in CSS pixels. */
  readonly css: Area;
  /** How many device pixels a CSS pixel is. */
  readonly pixelRatio: number;
  /** How round the stage's corners are, as a radius in its units. */
  readonly rounding: number;
  /** How round the stage's corners are, as a radius in CSS pixels, as a well the page shows in its place rounds them. */
  readonly roundingCss: number;
  /** Where the fuzzball's middle stands, in the stage's units from its middle, unlike the boxes after it. */
  readonly fuzzball: FuzzballPlacing;
  /** The least box a tap on the fuzzball lands in, in CSS pixels, which the view's `fuzzballDrop()` grows over its fur. */
  readonly fuzzballBox: Area;
  /** The box of each of a room's spots, in CSS pixels, the room being decorated or the room a look stands in. */
  readonly spots: Readonly<Record<SpotId, Area>>;
  /** Each corner button, in CSS pixels. */
  readonly corners: Readonly<Record<Corner, CornerButton>>;
}

/** Describes the stage at rest. */
export interface StageView {
  readonly on: OnStage;
  readonly palette: ArtPalette;
  readonly lessMotion: boolean;
  readonly layout: StageLayout;
}
