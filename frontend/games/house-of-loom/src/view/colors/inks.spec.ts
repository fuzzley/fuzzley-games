import { cssHex } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import type { Felt } from "../art/art_palette";
import { STAGE_INKS } from "./inks";

/** Pinned eye, glint, spark, and felt hex entries for each color mode, in palette order. */
const PINNED_STAGE_INKS = {
  dark: {
    marks: [
      ["eye", "#0d1524"],
      ["glint", "#ffffff"],
      ["spark", "#fff3a6"],
    ],
    felt: [
      ["cream", "#f3e6c8"],
      ["oat", "#dcc9a3"],
      ["taupe", "#b79a78"],
      ["wood", "#a8744b"],
      ["steel", "#9fb0c6"],
      ["night", "#3a4660"],
      ["white", "#f6f9fd"],
      ["gold", "#f2c53a"],
      ["straw", "#e9cf86"],
      ["leaf", "#62c46a"],
      ["red", "#f0625c"],
      ["glass", "#bfe6ff"],
    ],
  },
  light: {
    marks: [
      ["eye", "#10151f"],
      ["glint", "#ffffff"],
      ["spark", "#e0a100"],
    ],
    felt: [
      ["cream", "#f7ecd2"],
      ["oat", "#dfcba4"],
      ["taupe", "#a88a69"],
      ["wood", "#8e5d38"],
      ["steel", "#7d8ca1"],
      ["night", "#2a3144"],
      ["white", "#ffffff"],
      ["gold", "#dba514"],
      ["straw", "#d9b85e"],
      ["leaf", "#2f9247"],
      ["red", "#d5312d"],
      ["glass", "#8fc9ee"],
    ],
  },
} as const satisfies Readonly<
  Record<
    ColorMode,
    {
      readonly marks: readonly (readonly [string, string])[];
      readonly felt: readonly (readonly [Felt, string])[];
    }
  >
>;

describe("STAGE_INKS", () => {
  it.each(["dark", "light"] as const)(
    "sets the eyes, their glint and the spark of a %s palette",
    (mode) => {
      const { eye, glint, spark } = STAGE_INKS[mode];

      expect([
        ["eye", cssHex(eye)],
        ["glint", cssHex(glint)],
        ["spark", cssHex(spark)],
      ]).toEqual(PINNED_STAGE_INKS[mode].marks);
    },
  );

  it.each(["dark", "light"] as const)(
    "lists every felt of a %s palette in order",
    (mode) => {
      const felts = Object.entries(STAGE_INKS[mode].felt).map(
        ([felt, color]) => [felt, cssHex(color)] as const,
      );

      expect(felts).toEqual(PINNED_STAGE_INKS[mode].felt);
    },
  );
});
