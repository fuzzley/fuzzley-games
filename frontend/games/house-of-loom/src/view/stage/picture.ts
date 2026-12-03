// Your picture (decision 19, C16), as the design's takePicture() draws it:
// the stage at rest, what stands behind the fuzzball and the fuzzball
// happy as it is dressed, with its corners square, for the shell to paint
// on the device 600 pixels a side.

import type { Painting } from "@fz/phaser/shapes";
import type { ArtPalette } from "../art/art_palette";
import { pictureOf } from "../art/drawing";
import { WHOLE_VIEW } from "../art/room/plan";
import type { FeelTuning } from "../moment/feel";
import { type RoomArt, stageDrawing } from "./stage_drawing";
import type { OnStage } from "./stage_view";

/** How many pixels a side a picture is painted (decision 19). */
export const PICTURE_SIDE = 600;

/**
 * Returns the stage at rest as a picture: what stands behind the fuzzball,
 * a backdrop or a room, and the fuzzball happy as it is dressed, the
 * stage's corners square.
 *
 * @throws RangeError for a stage that shows a room, where the house's
 *   drawings weren't handed in.
 */
export function yourPicture(
  on: OnStage,
  palette: ArtPalette,
  feel: FeelTuning,
  roomArt: RoomArt | undefined,
): Painting {
  return pictureOf(
    WHOLE_VIEW,
    stageDrawing(on, palette, {
      rounding: 0,
      feel,
      face: "happy",
      ...(roomArt === undefined ? {} : { roomArt }),
    }),
  );
}
