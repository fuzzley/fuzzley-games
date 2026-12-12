import { keysOf } from "@fz/core/records";
import { ROOM_THING_IDS } from "../../../rules/catalog/room_things";
import { ROOM_IDS, ROOMS } from "../../../rules/catalog/rooms";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import ART_VIEWS from "../../../testing/fixtures/art_views.json";
import { portMarks } from "../../../testing/svg_marks";
import { roomDrawing } from "../../stage/stage_drawing";
import { ROOM_ART } from "./room_art";

describe("ROOM_ART", () => {
  it("draws each room thing, in the catalog's order", () => {
    expect(keysOf(ROOM_ART)).toEqual(ROOM_THING_IDS);
  });

  it.each(keysOf(ROOM_ART))("draws %s in its pinned view", (id) => {
    expect(ROOM_ART[id].view).toEqual(
      ART_VIEWS.roomViews[id].map((number): unknown =>
        expect.closeTo(number, 2),
      ),
    );
  });
});

describe("ROOM_ART in the rooms as a game finds them", () => {
  it.each(ROOM_IDS)(
    "draws the %s whole on the dark palette matching its pinned marks",
    (id) => {
      const palette = referencePalette("dark");

      const drawn = roomDrawing(ROOMS[id].decor, palette, ROOM_ART);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.roomArt[id].dark,
      );
    },
  );

  it.each(ROOM_IDS)(
    "draws the %s whole on the light palette matching its pinned marks",
    (id) => {
      const palette = referencePalette("light");
      const { decor } = ROOMS[id];

      const drawn = roomDrawing(decor, palette, ROOM_ART);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.roomArt[id].light,
      );
    },
  );
});
