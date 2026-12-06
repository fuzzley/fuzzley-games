import catalogs from "../../testing/fixtures/catalogs.json";
import { STYLE_IDS, STYLE_NAMES, isStyleId, styleWords } from "./styles";

describe("STYLE_IDS", () => {
  it("lists the 8 styles, in order", () => {
    expect(STYLE_IDS).toEqual(catalogs.styles.map(([id]) => id));
  });
});

describe("STYLE_NAMES", () => {
  it("names each style as pinned", () => {
    expect(Object.entries(STYLE_NAMES)).toEqual(catalogs.styles);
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
