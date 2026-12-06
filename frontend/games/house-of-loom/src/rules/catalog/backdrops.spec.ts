import catalogs from "../../testing/fixtures/catalogs.json";
import { BACKDROPS, BACKDROP_IDS, isBackdropId } from "./backdrops";

describe("BACKDROP_IDS", () => {
  it("lists the 9 backdrops, in a shelf's order", () => {
    expect(BACKDROP_IDS).toEqual(catalogs.backdrops.map(({ id }) => id));
  });
});

describe("BACKDROPS", () => {
  it("lists each backdrop with its pinned name and styles", () => {
    expect(Object.values(BACKDROPS)).toEqual(catalogs.backdrops);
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
