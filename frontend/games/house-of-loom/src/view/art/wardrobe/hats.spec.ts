import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import ART_VIEWS from "../../../testing/fixtures/art_views.json";
import { thingMarks } from "../../../testing/svg_marks";
import { HAT_ART } from "./hats";

/** The hats, in the order the art lists them. */
const HAT_IDS = keysOf(HAT_ART);

/** Each hat, in each reference palette mode. */
const CASES = HAT_IDS.flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

describe("HAT_ART", () => {
  it("draws each hat in pinned order", () => {
    expect(HAT_IDS).toEqual([
      "beanie",
      "earmuffs",
      "nightcap",
      "partyHat",
      "propeller",
      "crown",
      "topHat",
      "beret",
      "sunHat",
      "witchHat",
      "pumpkin",
      "cap",
      "sweatband",
      "flowerCrown",
      "sprout",
      "antennae",
    ]);
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(HAT_ART[id], palette.dyes[dye], palette),
      );

      expect(canonicalDigest(drawn)).toBe(ART_MARKS.wardrobe[id][mode]);
    },
  );

  it.each(HAT_IDS)(
    "presses the fur under the %s over its pinned span",
    (id) => {
      const { press } = HAT_ART[id];

      expect(press ?? null).toEqual(ART_VIEWS.hatPress[id]);
    },
  );
});
