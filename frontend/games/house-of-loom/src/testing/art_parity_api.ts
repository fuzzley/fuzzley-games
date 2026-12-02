// What tools/art-parity.mjs holds to the design's own drawings, which it
// loads through Vite: each drawing the port makes, by the name of the
// design's file in docs/fuzz-dress-up/art/svg/ that draws it, in the
// design's dark palette, a thing worn in the dye the design's wardrobe
// gives it and a room thing in the dye its room plan gives it, Liana in
// the dark mode's own colors, which are its, or a backdrop at dusk, and in
// the box the design's file shows; and each room of the house as a game
// finds it, drawn whole.

import { keysOf } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import { svgOf } from "@fz/phaser/shapes";
import { BACKDROP_IDS } from "../rules/catalog/backdrops";
import { CUT_IDS } from "../rules/catalog/cuts";
import { type DyeId, isDyeId } from "../rules/catalog/dyes";
import { type RoomThingId, isRoomThingId } from "../rules/catalog/room_things";
import { ROOM_IDS, ROOMS } from "../rules/catalog/rooms";
import type { ThingId } from "../rules/catalog/wardrobe";
import { type ThingDrawing, pictureOf } from "../view/art/drawing";
import { LIANA_PICTURES } from "../view/art/liana";
import { ABOVE_ART } from "../view/art/room/above";
import { CORNER_ART } from "../view/art/room/corner";
import { FLOOR_ART } from "../view/art/room/floors";
import { FURNITURE_ART } from "../view/art/room/furniture";
import { ROOM_SIDE } from "../view/art/room/plan";
import { ROOM_ART } from "../view/art/room/room_art";
import { RUG_ART } from "../view/art/room/rugs";
import { HANGING_ART } from "../view/art/room/wall";
import { WALLS_ART } from "../view/art/room/walls";
import { WINDOW_ART } from "../view/art/room/windows";
import { THING_ART } from "../view/art/things";
import { CLINGER_ART } from "../view/art/wardrobe/clingers";
import { FACE_ART } from "../view/art/wardrobe/face";
import { GLASSES_ART } from "../view/art/wardrobe/glasses";
import { HAT_ART } from "../view/art/wardrobe/hats";
import { NECK_ART } from "../view/art/wardrobe/neck";
import { SEAT_ART } from "../view/art/wardrobe/seats";
import { roomDrawing } from "../view/stage/stage_drawing";
import { designText } from "./design_files";
import { designPalette } from "./design_palette";

/** Describes a drawing the port makes, by the name of the design's file that draws it, less its `.svg`. */
export interface PortDrawing {
  readonly name: string;
  /** The drawing written by `svgOf()`, in its own units, its picture the box the design's file shows. */
  readonly svg: string;
}

/** Holds what `tools/art-parity.mjs` holds to the design's drawings. */
export interface ArtParityApi {
  /** What the drawings are drawn on, the design's stage, in CSS hex. */
  readonly background: string;
  /** Every drawing the port makes that the design draws in a file, in the order the tool shows them. */
  readonly drawings: readonly PortDrawing[];
}

/** The design's dark palette, which its files are drawn in. */
const PALETTE = designPalette("dark");

/** Returns each cut's tile, as the design's file draws it: in the Blue dye. */
function cutDrawings(): readonly PortDrawing[] {
  return CUT_IDS.map((cut) => {
    const { view, draw } = THING_ART[`cut:${cut}`];
    return {
      name: `cut-${cut}`,
      svg: svgOf(pictureOf(view, draw(PALETTE.dyes.blue, PALETTE))),
    };
  });
}

/** Returns Liana's two pictures, as the design's files draw them: her whole, and her mark. */
function lianaDrawings(): readonly PortDrawing[] {
  const { whole, mark } = LIANA_PICTURES.dark;
  return [
    { name: "liana", svg: svgOf(whole) },
    { name: "liana-mark", svg: svgOf(mark) },
  ];
}

/** Returns each backdrop's tile, as the design's file of it draws it: its scene whole, at dusk, which takes no dye. */
function backdropDrawings(): readonly PortDrawing[] {
  return BACKDROP_IDS.map((id) => {
    const { view, draw } = THING_ART[`backdrop:${id}`];
    return {
      name: `backdrop-${id}`,
      svg: svgOf(pictureOf(view, draw(PALETTE.dyes.blue, PALETTE))),
    };
  });
}

/** Returns each room of the house as a game finds it, as the design's file of it draws it: whole, 400 units a side about its middle. */
function roomDrawings(): readonly PortDrawing[] {
  return ROOM_IDS.map((id) => ({
    name: `house-${id}`,
    svg: svgOf(
      pictureOf(
        [0, 0, ROOM_SIDE / 2],
        roomDrawing(ROOMS[id].decor, PALETTE, (thing) => ROOM_ART[thing]),
      ),
    ),
  }));
}

/** The design's wardrobe, whose records name the dye each thing comes in. */
const WARDROBE = designText("art/wardrobe.mjs");

/** The design's room plan, whose catalog names the dye each room thing comes in. */
const ROOM_PLAN = designText("art/room-plan.mjs");

/**
 * Returns the dye the design's wardrobe gives a thing, or its room plan a
 * room thing, which its file is drawn in.
 *
 * @throws {RangeError} Where the wardrobe or the room plan gives the thing
 *   no dye.
 */
function designDyeOf(id: ThingId | RoomThingId): DyeId {
  const [path, text] = isRoomThingId(id)
    ? ["art/room-plan.mjs", ROOM_PLAN]
    : ["art/wardrobe.mjs", WARDROBE];
  const dye = new RegExp(`id: "${id}",[^}]*?\\bdye: "(\\w+)"`).exec(text)?.[1];
  if (!isDyeId(dye)) {
    throw new RangeError(`${path} gives ${id} no dye.`);
  }
  return dye;
}

/** Returns each thing worn in a slot, or each room thing in a spot, as the design's file of it draws it, named by the slot or by `room-` and the spot: its part behind the fuzzball, then its part over it or in its spot, in its own dye. */
function wornDrawings<K extends ThingId | RoomThingId>(
  slot: string,
  art: Readonly<Record<K, ThingDrawing>>,
): readonly PortDrawing[] {
  return keysOf(art).map((id) => {
    const { view, draw, behind } = art[id];
    const dye = PALETTE.dyes[designDyeOf(id)];
    return {
      name: `${slot}-${id}`,
      svg: svgOf(
        pictureOf(view, [
          ...(behind?.(dye, PALETTE) ?? []),
          ...draw(dye, PALETTE),
        ]),
      ),
    };
  });
}

/** What `tools/art-parity.mjs` holds to the design's drawings: the port's, on the design's stage. */
export const ART_PARITY_API: ArtParityApi = {
  background: cssHex(PALETTE.well),
  drawings: [
    ...cutDrawings(),
    ...lianaDrawings(),
    ...wornDrawings("hat", HAT_ART),
    ...wornDrawings("glasses", GLASSES_ART),
    ...wornDrawings("neck", NECK_ART),
    ...wornDrawings("face", FACE_ART),
    ...wornDrawings("clinger", CLINGER_ART),
    ...wornDrawings("seat", SEAT_ART),
    ...wornDrawings("room-walls", WALLS_ART),
    ...wornDrawings("room-floor", FLOOR_ART),
    ...wornDrawings("room-window", WINDOW_ART),
    ...wornDrawings("room-hanging", HANGING_ART),
    ...wornDrawings("room-above", ABOVE_ART),
    ...wornDrawings("room-rug", RUG_ART),
    ...wornDrawings("room-big", FURNITURE_ART),
    ...wornDrawings("room-corner", CORNER_ART),
    ...backdropDrawings(),
    ...roomDrawings(),
  ],
};
