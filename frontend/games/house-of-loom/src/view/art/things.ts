// The wardrobe's drawings by its things' ids: each thing worn, each cut
// and each backdrop, as a tile shows it, and each thing worn as the stage
// draws it too.

import type { BackdropId } from "../../rules/catalog/backdrops";
import type { CutId } from "../../rules/catalog/cuts";
import type { ThingId } from "../../rules/catalog/wardrobe";
import { BACKDROP_ART } from "./backdrops";
import { body } from "./doll";
import type { ThingDrawing } from "./drawing";
import { eyes } from "./eyes";
import { CLINGER_ART } from "./wardrobe/clingers";
import { FACE_ART } from "./wardrobe/face";
import { GLASSES_ART } from "./wardrobe/glasses";
import { HAT_ART } from "./wardrobe/hats";
import { NECK_ART } from "./wardrobe/neck";
import { SEAT_ART } from "./wardrobe/seats";

/** Returns a cut's drawing, as the design's file of it draws it: a fuzzball with that cut, Soft, in the dye, its eyes at rest. */
function cutDrawing(cut: CutId): ThingDrawing {
  return {
    view: [0, 0, 180],
    draw: (dye, palette) => [
      ...body({ cut, charge: 1, dye }),
      ...eyes("rest", palette),
    ],
  };
}

/** A drawing of the wardrobe's: a thing worn, by its id, or a cut or a backdrop, by its kind and id, as `start.json` names them. */
export type ThingArtId = ThingId | `cut:${CutId}` | `backdrop:${BackdropId}`;

/** The wardrobe's drawings, each worn thing's in the order the catalog lists them, then each cut's and each backdrop's. */
export const THING_ART = {
  ...HAT_ART,
  ...GLASSES_ART,
  ...NECK_ART,
  ...FACE_ART,
  ...CLINGER_ART,
  ...SEAT_ART,
  "cut:round": cutDrawing("round"),
  "cut:spiky": cutDrawing("spiky"),
  "cut:topknot": cutDrawing("topknot"),
  "cut:curly": cutDrawing("curly"),
  "cut:fringe": cutDrawing("fringe"),
  "cut:tufts": cutDrawing("tufts"),
  "cut:mohawk": cutDrawing("mohawk"),
  "cut:shaggy": cutDrawing("shaggy"),
  "cut:bunches": cutDrawing("bunches"),
  "cut:smooth": cutDrawing("smooth"),
  "cut:star": cutDrawing("star"),
  "cut:swirl": cutDrawing("swirl"),
  ...BACKDROP_ART,
} as const satisfies Readonly<Record<ThingArtId, ThingDrawing>>;
