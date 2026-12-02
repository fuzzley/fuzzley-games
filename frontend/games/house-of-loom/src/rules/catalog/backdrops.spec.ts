import { designPart, idsIn } from "../../testing/design_files";
import { BACKDROP_IDS, isBackdropId } from "./backdrops";

describe("BACKDROP_IDS", () => {
  it("lists the design's 9 backdrops, in a shelf's order", () => {
    expect(BACKDROP_IDS).toEqual(
      idsIn(
        designPart("art/backdrops.mjs", "const LIST", "export const BACKDROPS"),
      ),
    );
  });
});

describe("isBackdropId", () => {
  it.each(BACKDROP_IDS)("takes %s", (id) => {
    expect(isBackdropId(id)).toBe(true);
  });

  it.each(["room:bath", "Beach", "toString", "", 0, null])(
    "refuses %j",
    (value) => {
      expect(isBackdropId(value)).toBe(false);
    },
  );
});
