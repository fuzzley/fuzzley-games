import { designPart } from "../../testing/design_files";
import { DYE_IDS, DYE_NAMES, isDyeId } from "./dyes";

/** The design's dyes, each its id and its name, in a shelf's order. */
const DESIGN_DYES = [
  ...designPart("art/palette.mjs", "const DYE_NAMES", "};").matchAll(
    /(\w+): "([^"]+)"/g,
  ),
].map(([, id, name]) => [id, name]);

describe("DYE_IDS", () => {
  it("lists the design's 12 dyes, in a shelf's order", () => {
    expect(DYE_IDS).toEqual(DESIGN_DYES.map(([id]) => id));
  });
});

describe("DYE_NAMES", () => {
  it("names each dye as the design does", () => {
    expect(Object.entries(DYE_NAMES)).toEqual(DESIGN_DYES);
  });
});

describe("isDyeId", () => {
  it.each(DYE_IDS)("takes %s", (id) => {
    expect(isDyeId(id)).toBe(true);
  });

  it.each(["red", "Blue", "toString", "", 0, null])("refuses %j", (value) => {
    expect(isDyeId(value)).toBe(false);
  });
});
