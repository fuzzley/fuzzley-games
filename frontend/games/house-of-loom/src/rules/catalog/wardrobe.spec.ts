import { designText, idsIn } from "../../testing/design_files";
import { THING_IDS, isThingId } from "./wardrobe";

describe("THING_IDS", () => {
  it("lists the design's 62 things worn, in its order", () => {
    const things = idsIn(designText("art/wardrobe.mjs"));

    expect(things).toHaveLength(62);
    expect(THING_IDS).toEqual(things);
  });
});

describe("isThingId", () => {
  it.each(THING_IDS)("takes %s", (id) => {
    expect(isThingId(id)).toBe(true);
  });

  it.each(["sofa", "cut:round", "Beanie", "constructor", "", 0, null])(
    "refuses %j",
    (value) => {
      expect(isThingId(value)).toBe(false);
    },
  );
});
