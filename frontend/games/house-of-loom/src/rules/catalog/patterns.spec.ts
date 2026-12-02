import { designPart, idsIn } from "../../testing/design_files";
import { PATTERN_IDS, isPatternId } from "./patterns";

describe("PATTERN_IDS", () => {
  it("lists the design's 6 patterns, in a shelf's order", () => {
    expect(PATTERN_IDS).toEqual(
      idsIn(designPart("art/doll.mjs", "export const PATTERNS", "];")),
    );
  });
});

describe("isPatternId", () => {
  it.each(PATTERN_IDS)("takes %s", (id) => {
    expect(isPatternId(id)).toBe(true);
  });

  it.each(["checks", "Plain", "hasOwnProperty", "", 2, undefined])(
    "refuses %j",
    (value) => {
      expect(isPatternId(value)).toBe(false);
    },
  );
});
