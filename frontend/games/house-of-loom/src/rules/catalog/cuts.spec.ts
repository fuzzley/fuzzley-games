import { designPart, idsIn } from "../../testing/design_files";
import { CUT_IDS, isCutId } from "./cuts";

describe("CUT_IDS", () => {
  it("lists the design's 12 cuts, in a shelf's order", () => {
    expect(CUT_IDS).toEqual(
      idsIn(designPart("art/doll.mjs", "const CUT_LIST", "];")),
    );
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
