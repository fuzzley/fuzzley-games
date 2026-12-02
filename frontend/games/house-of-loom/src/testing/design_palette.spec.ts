import {
  designPalette,
  dyeForDesign,
  furForDesign,
  paletteForDesign,
} from "./design_palette";

describe("designPalette", () => {
  it("takes each color the art takes by role from the design's Midnight blue", () => {
    const { page, well, raised, eye, spark } = designPalette("dark");

    expect({ page, well, raised, eye, spark }).toEqual({
      page: 0x0e1a2b,
      well: 0x16253f,
      raised: 0x22375a,
      eye: 0x0d1524,
      spark: 0xfff3a6,
    });
  });

  it("takes them from its Classic felt in the light mode", () => {
    const { panel, edge, good } = designPalette("light");

    expect({ panel, edge, good }).toEqual({
      panel: 0xffffff,
      edge: 0xcdd5e0,
      good: 0x288040,
    });
  });

  it("dyes as the stage does, rimming a mid-tone dye against its stage", () => {
    const { dyes } = designPalette("light");

    expect({ blue: dyes.blue.rim, gold: dyes.gold.rim }).toEqual({
      blue: undefined,
      gold: dyes.gold.dark,
    });
  });
});

describe("paletteForDesign", () => {
  it("returns the design's own palette of a mode, as its drawings take one", async () => {
    const palette = await paletteForDesign("light");

    expect(palette).toMatchObject({ id: "felt", mode: "light" });
  });
});

describe("dyeForDesign", () => {
  it("returns the design's own dye of an id in its palette of a mode", async () => {
    const dye = await dyeForDesign("gold", "light");

    expect(dye).toMatchObject({ id: "gold", main: "#cf9300" });
  });
});

describe("furForDesign", () => {
  it("returns the main color of the design's own dye of an id, as its room takes a fuzzball's fur", async () => {
    const fur = await furForDesign("cotton", "light");

    expect(fur).toBe("#fbfcfe");
  });
});
