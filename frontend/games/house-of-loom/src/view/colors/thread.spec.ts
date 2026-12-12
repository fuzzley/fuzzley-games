import { DYE_IDS } from "../../rules/catalog/dyes";
import { referencePalette } from "../../testing/reference_palette";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { mix } from "../art/kit";
import { contrast } from "./deepen";
import { READS, paddingOf, threadOf, weaveInkOf } from "./thread";

/** The design's dark palette, Midnight blue's. */
const DARK = referencePalette("dark");

/** A dye whose main color and shade are the given ones, its tint the main. */
function dyed(main: number, dark: number): DyeInks {
  return { main, dark, light: main };
}

describe("threadOf", () => {
  it("sews the stitch in the dye softened toward the panel, the trim in the dye a little toward the page", () => {
    const { blue } = DARK.dyes;

    const { stitch, felt } = threadOf(DARK, blue);

    expect({ stitch, felt }).toEqual({
      stitch: mix(blue.main, DARK.panel, 0.42),
      felt: mix(blue.main, DARK.page, 0.12),
    });
  });

  it("lays the wave in as much of the felt as the mode takes, where the dimmer text reads on it", () => {
    const light = referencePalette("light");
    const { blue } = light.dyes;

    const { tint } = threadOf(light, blue);

    expect(tint).toBe(mix(light.panel, blue.main, 0.13));
  });

  it("lays the wave a step fainter at a time, to the strongest share at which the dimmer text reads", () => {
    // The design's dark palette's dimmer text keeps 4.4:1 on Blue's wave at
    // 0.14 of its felt, and 4.5:1 at 0.12.
    const { blue } = DARK.dyes;

    const { tint } = threadOf(DARK, blue);

    expect(tint).toBe(mix(DARK.panel, blue.main, 0.12));
  });

  it("sews the stitch in the dye's shade where its softened color doesn't show on the panel", () => {
    const shade = DARK.text;

    const { stitch } = threadOf(DARK, dyed(DARK.panel, shade));

    expect(stitch).toBe(mix(shade, DARK.panel, 0.2));
  });

  it("sews the stitch in the dimmer text's color where neither shows on the panel", () => {
    const { stitch } = threadOf(DARK, dyed(DARK.panel, DARK.panel));

    expect(stitch).toBe(DARK.dim);
  });

  it("cuts the trim from the dye's shade where its main color doesn't show on the page", () => {
    const shade = DARK.text;

    const { felt } = threadOf(DARK, dyed(DARK.page, shade));

    expect(felt).toBe(mix(shade, DARK.page, 0.12));
  });

  it("cuts the trim from the dimmer text's color where neither shows on the page", () => {
    const { felt } = threadOf(DARK, dyed(DARK.page, DARK.page));

    expect(felt).toBe(mix(DARK.dim, DARK.page, 0.12));
  });

  it.each(["dark", "light"] as const)(
    "keeps the panel's dimmer text readable on the wave under every dye, %s",
    (mode) => {
      const palette = referencePalette(mode);

      const faint = DYE_IDS.filter(
        (dye) =>
          contrast(palette.dim, threadOf(palette, palette.dyes[dye]).tint) <
          READS,
      );

      expect(faint).toEqual([]);
    },
  );

  it("lays the faintest wave where the dimmer text can't read on the panel at all", () => {
    const blurred: ArtPalette = { ...DARK, dim: DARK.panel };

    const { gold } = DARK.dyes;

    const { tint } = threadOf(blurred, gold);

    expect(tint).toBe(mix(DARK.panel, gold.main, 0.02));
  });
});

describe("paddingOf", () => {
  it("pads a raised thing in the edges' color in a dark palette, lighter than the page", () => {
    const { raised } = paddingOf(DARK);

    expect(raised).toBe(DARK.edge);
  });

  it("pads a raised thing a little toward the dimmer text in a light palette, darker than the page", () => {
    const light = referencePalette("light");

    const { raised } = paddingOf(light);

    expect(raised).toBe(mix(light.edge, light.dim, 0.3));
  });

  it("pads a main button in a deeper shade of the accent", () => {
    const { main } = paddingOf(DARK);

    expect(main).toBe(mix(DARK.accent, 0x000000, 0.3));
  });
});

describe("weaveInkOf", () => {
  it.each([
    ["dark", 0.04],
    ["light", 0.045],
  ] as const)(
    "prints the weave in a little of the text over the page in a %s palette",
    (mode, share) => {
      const palette = referencePalette(mode);

      const ink = weaveInkOf(palette);

      expect(ink).toBe(mix(palette.page, palette.text, share));
    },
  );
});
