import { referencePalette } from "./reference_palette";

describe("referencePalette", () => {
  it("builds the dark Midnight blue reference palette with its pinned role colors", () => {
    const { page, well, raised, eye, spark } = referencePalette("dark");

    expect({ page, well, raised, eye, spark }).toEqual({
      page: 0x0e1a2b,
      well: 0x16253f,
      raised: 0x22375a,
      eye: 0x0d1524,
      spark: 0xfff3a6,
    });
  });

  it("builds the light Classic felt reference palette with its pinned role colors", () => {
    const { panel, edge, good } = referencePalette("light");

    expect({ panel, edge, good }).toEqual({
      panel: 0xffffff,
      edge: 0xcdd5e0,
      good: 0x288040,
    });
  });

  it("dyes as the stage does, rimming a mid-tone dye against its stage", () => {
    const { dyes } = referencePalette("light");

    expect({ blue: dyes.blue.rim, gold: dyes.gold.rim }).toEqual({
      blue: undefined,
      gold: dyes.gold.dark,
    });
  });
});
