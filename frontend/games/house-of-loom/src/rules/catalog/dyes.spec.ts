import catalogs from "../../testing/fixtures/catalogs.json";
import { DYE_IDS, DYE_NAMES, isDyeId } from "./dyes";

describe("DYE_IDS", () => {
  it("lists the 12 dyes, in a shelf's order", () => {
    expect(DYE_IDS).toEqual(catalogs.dyes.map(([id]) => id));
  });
});

describe("DYE_NAMES", () => {
  it("names each dye as pinned", () => {
    expect(Object.entries(DYE_NAMES)).toEqual(catalogs.dyes);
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
