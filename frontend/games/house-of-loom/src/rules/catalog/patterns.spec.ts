import catalogs from "../../testing/fixtures/catalogs.json";
import { PATTERNS, PATTERN_IDS, isPatternId } from "./patterns";

describe("PATTERN_IDS", () => {
  it("lists the 6 patterns, in a shelf's order", () => {
    expect(PATTERN_IDS).toEqual(catalogs.patterns.map(({ id }) => id));
  });
});

describe("PATTERNS", () => {
  it("lists each pattern with its pinned name and line", () => {
    expect(Object.values(PATTERNS)).toEqual(catalogs.patterns);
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
