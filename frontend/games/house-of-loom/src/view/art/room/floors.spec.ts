import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { portMarks, thingMarks } from "../../../testing/svg_marks";
import { surfaceBehind } from "../../colors/deepen";
import { FLOOR_ART } from "./floors";

/** Each floor, in each reference palette mode. */
const CASES = keysOf(FLOOR_ART).flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("FLOOR_ART", () => {
  it.each(CASES)(
    "draws the %s floor in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(FLOOR_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.room[id][mode]);
    },
  );

  it.each(keysOf(FLOOR_ART))(
    "draws the %s floor in every dye behind white fur on the light palette matching its pinned marks",
    (id) => {
      const palette = referencePalette("light");
      const white = palette.dyes.cotton.main;

      const drawn = DYE_IDS.map((dye) =>
        portMarks(
          FLOOR_ART[id].draw(
            surfaceBehind(palette.dyes[dye], "floor", palette, [white]),
            palette,
          ),
        ),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.roomBehindWhite.floors[id]);
    },
  );
});
