import { designPart } from "../../testing/design_files";
import { STYLE_IDS, STYLE_NAMES, isStyleId, styleWords } from "./styles";

/** The design's styles, each its id and its name, in its order. */
const DESIGN_STYLES = [
  ...designPart("art/wardrobe.mjs", "export const STYLES", "});").matchAll(
    /(\w+): \{ name: "([^"]+)"/g,
  ),
].map(([, id, name]) => [id, name]);

describe("STYLE_IDS", () => {
  it("lists the design's 8 styles, in its order", () => {
    expect(STYLE_IDS).toEqual(DESIGN_STYLES.map(([id]) => id));
  });
});

describe("STYLE_NAMES", () => {
  it("names each style as the design does", () => {
    expect(Object.entries(STYLE_NAMES)).toEqual(DESIGN_STYLES);
  });
});

describe("isStyleId", () => {
  it.each(STYLE_IDS)("takes %s", (id) => {
    expect(isStyleId(id)).toBe(true);
  });

  it.each(["rainy", "Sunny", "constructor", "", 1, undefined])(
    "refuses %j",
    (value) => {
      expect(isStyleId(value)).toBe(false);
    },
  );
});

describe("styleWords", () => {
  it("names each style, in its order, between commas", () => {
    expect(styleWords(["sunny", "garden"])).toBe("Sunny, Garden");
  });

  it("says nothing of a thing with no style", () => {
    expect(styleWords([])).toBe("");
  });
});
