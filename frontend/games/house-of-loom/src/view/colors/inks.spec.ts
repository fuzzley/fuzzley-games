import { cssHex } from "@fz/phaser/color";
import { designColors } from "../../testing/design_files";
import { STAGE_INKS } from "./inks";

describe("STAGE_INKS", () => {
  it.each(["dark", "light"] as const)(
    "takes the eyes, their glint and the spark of a %s palette from the design's palette of that mode",
    (mode) => {
      const { eye, glint, spark } = STAGE_INKS[mode];

      expect(
        designColors(mode, 2).filter(([name]) =>
          ["eye", "glint", "spark"].includes(name),
        ),
      ).toEqual([
        ["eye", cssHex(eye)],
        ["glint", cssHex(glint)],
        ["spark", cssHex(spark)],
      ]);
    },
  );

  it.each(["dark", "light"] as const)(
    "takes every felt of a %s palette from the design's palette of that mode, in its order",
    (mode) => {
      const felts = Object.entries(STAGE_INKS[mode].felt).map(
        ([felt, color]) => [felt, cssHex(color)] as const,
      );

      expect(felts).toEqual(designColors(mode, 4));
    },
  );
});
