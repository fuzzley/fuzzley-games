import { keysOf } from "@fz/core/records";
import { ROOM_THING_IDS } from "../../../rules/catalog/room_things";
import { designFiles, designView } from "../../../testing/design_files";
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
