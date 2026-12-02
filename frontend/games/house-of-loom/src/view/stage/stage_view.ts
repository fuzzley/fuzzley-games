// What the scene draws at rest, handed to it whole and replaced whole as
// anything on it changes: what stands on the stage, the palette, whether
// the player asks for less motion, and where the stage lies.

import type { Area } from "@fz/phaser/shapes";
import type { RoomId } from "../../rules/catalog/rooms";
import type { Decor, House } from "../../rules/house/decor";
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

/** Describes where the stage lies on the canvas. */
export interface StageLayout {
  /** The stage's square, in device pixels, its edges on whole pixels. */
  readonly stage: Area;
  /** How many device pixels one of the design's units is, the scale a drawing is placed at. */
  readonly unit: number;
}

/** Describes the stage at rest. */
export interface StageView {
  readonly on: OnStage;
  readonly palette: ArtPalette;
  readonly lessMotion: boolean;
  readonly layout: StageLayout;
}
