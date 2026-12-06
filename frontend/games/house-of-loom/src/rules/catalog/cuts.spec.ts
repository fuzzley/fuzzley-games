import catalogs from "../../testing/fixtures/catalogs.json";
import { CUTS, CUT_IDS, isCutId } from "./cuts";

describe("CUT_IDS", () => {
  it("lists the 12 cuts, in a shelf's order", () => {
    expect(CUT_IDS).toEqual(catalogs.cuts.map(({ id }) => id));
  });
});

describe("CUTS", () => {
  it("lists each cut with its pinned name and line", () => {
    expect(Object.values(CUTS)).toEqual(catalogs.cuts);
  });
});

describe("isCutId", () => {
  it.each(CUT_IDS)("takes %s", (id) => {
    expect(isCutId(id)).toBe(true);
  });

  it.each(["bald", "Round", "valueOf", "", 3, null])("refuses %j", (value) => {
    expect(isCutId(value)).toBe(false);
  });
});
