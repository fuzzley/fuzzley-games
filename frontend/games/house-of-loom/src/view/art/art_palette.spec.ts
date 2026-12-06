import { ART_COLORS, FELTS } from "./art_palette";

describe("ART_COLORS", () => {
  it("lists all 14 art palette color roles in order", () => {
    expect(ART_COLORS).toEqual([
      "page",
      "panel",
      "well",
      "raised",
      "edge",
      "text",
      "dim",
      "accent",
      "onAccent",
      "good",
      "warning",
      "eye",
      "glint",
      "spark",
    ]);
  });
});

describe("FELTS", () => {
  it("lists all 12 neutral felt colors in order", () => {
    expect(FELTS).toEqual([
      "cream",
      "oat",
      "taupe",
      "wood",
      "steel",
      "night",
      "white",
      "gold",
      "straw",
      "leaf",
      "red",
      "glass",
    ]);
  });
});
