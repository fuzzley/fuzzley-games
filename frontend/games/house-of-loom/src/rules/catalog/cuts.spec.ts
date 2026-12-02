import { isRecord } from "@fz/core/json";
import { designExport, designPart, idsIn } from "../../testing/design_files";
import { CUTS, CUT_IDS, isCutId } from "./cuts";

/** Returns the cuts the design's art/doll.mjs lists, in its order, each with its id, its name and its line. */
async function designCuts(): Promise<readonly unknown[]> {
  const cuts = await designExport("art/doll.mjs", "CUTS");
  if (!isRecord(cuts)) return [];
  return Object.values(cuts).map((cut) =>
    isRecord(cut)
      ? { id: cut["id"], name: cut["name"], line: cut["line"] }
      : cut,
  );
}

describe("CUT_IDS", () => {
  it("lists the design's 12 cuts, in a shelf's order", () => {
    expect(CUT_IDS).toEqual(
      idsIn(designPart("art/doll.mjs", "const CUT_LIST", "];")),
    );
  });
});

describe("CUTS", () => {
  it("lists each cut as the design does, with its name and its line", async () => {
    const cuts = await designCuts();

    expect(Object.values(CUTS)).toEqual(cuts);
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
