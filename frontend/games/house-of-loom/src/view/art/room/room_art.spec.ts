import { keysOf } from "@fz/core/records";
import { ROOM_THING_IDS } from "../../../rules/catalog/room_things";
import { ROOM_IDS, ROOMS } from "../../../rules/catalog/rooms";
import {
  designFiles,
  designText,
  designView,
} from "../../../testing/design_files";
import {
  designPalette,
  paletteForDesign,
} from "../../../testing/design_palette";
import { designMarks, marksOf, portMarks } from "../../../testing/design_svg";
import { type RoomArtOf, roomDrawing } from "../../stage/stage_drawing";
import { isStandIn } from "../drawing";
import { STAND_INS } from "../things";
import { ROOM_ART } from "./room_art";

/** The design's drawings, each written as an SVG file in art/svg/. */
const SVGS = designFiles("art/svg");

/** Returns the view the design draws a room thing in, from its SVG file. */
function designViewOf(id: string): readonly number[] {
  const file = SVGS.find(
    (each) => each.startsWith("room-") && each.endsWith(`-${id}.svg`),
  );
  return designView(`art/svg/${file ?? `<no file for ${id}>`}`);
}

/** Each room thing's drawing, as the shell hands ROOM_ART in once it has loaded it. */
const ROOM_ART_OF: RoomArtOf = (id) => ROOM_ART[id];

describe("ROOM_ART", () => {
  it("draws each room thing, in the catalog's order", () => {
    expect(keysOf(ROOM_ART)).toEqual(ROOM_THING_IDS);
  });

  it.each(keysOf(ROOM_ART))("draws %s in the view the design does", (id) => {
    expect(ROOM_ART[id].view).toEqual(
      designViewOf(id).map((number): unknown => expect.closeTo(number, 2)),
    );
  });
});

describe("STAND_INS", () => {
  it("lists every drawing of the house's that is a stand-in, as room:<id>", () => {
    expect(STAND_INS.filter((id) => id.startsWith("room:"))).toEqual(
      keysOf(ROOM_ART)
        .filter((id) => isStandIn(ROOM_ART[id]))
        .map((id) => `room:${id}`),
    );
  });
});

describe("ROOM_ART in the rooms as a game finds them", () => {
  it.each(ROOM_IDS)(
    "draws the %s whole as the design's file of it does",
    (id) => {
      const palette = designPalette("dark");

      const drawn = roomDrawing(ROOMS[id].decor, palette, ROOM_ART_OF);

      expect(portMarks(drawn)).toEqual(
        marksOf(designText(`art/svg/house-${id}.svg`)),
      );
    },
  );

  it.each(ROOM_IDS)(
    "draws the %s whole on the light palette as the design's room does",
    async (id) => {
      const palette = designPalette("light");
      const { decor } = ROOMS[id];

      const drawn = roomDrawing(decor, palette, ROOM_ART_OF);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          "art/room.mjs",
          "roomSvg",
          decor,
          await paletteForDesign("light"),
        ),
      );
    },
  );
});
