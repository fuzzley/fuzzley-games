import { isRecord } from "@fz/core/json";
import { keysOf } from "@fz/core/records";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { designExport, designPart, idsIn } from "../../../testing/design_files";
import { designPalette } from "../../../testing/design_palette";
import { designThingMarks, thingMarks } from "../../../testing/design_svg";
import { HAT_ART, type HatId } from "./hats";

/** The hats, in the order the port lists them. */
const HAT_IDS = keysOf(HAT_ART);

/** Each hat, in each of the design's palettes. */
const CASES = HAT_IDS.flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

/** Returns the span of the fur's edge the design's wardrobe says a hat presses flat, none where it presses none. */
async function designPress(id: HatId): Promise<unknown> {
  const items = await designExport("art/wardrobe.mjs", "ITEM");
  const hat = isRecord(items) ? items[id] : undefined;
  if (!isRecord(hat)) {
    throw new RangeError(`The design's wardrobe has no ${id}.`);
  }
  return hat["press"];
}

describe("HAT_ART", () => {
  it("draws each hat the design's wardrobe lists, in its order", () => {
    expect(HAT_IDS).toEqual(
      idsIn(designPart("art/wardrobe.mjs", "const HATS", "];")),
    );
  });

  it.each(CASES)(
    "draws the %s in every dye on the %s palette as the design does",
    async (id, mode) => {
      const palette = designPalette(mode);

      const drawn = DYE_IDS.map((dye) =>
        thingMarks(HAT_ART[id], palette.dyes[dye], palette),
      );

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map((dye) => designThingMarks(id, dye, mode)),
        ),
      );
    },
  );

  it.each(HAT_IDS)(
    "presses the fur under the %s as the design does",
    async (id) => {
      const { press } = HAT_ART[id];

      expect(press).toEqual(await designPress(id));
    },
  );
});
