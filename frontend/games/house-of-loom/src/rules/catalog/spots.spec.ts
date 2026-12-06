import catalogs from "../../testing/fixtures/catalogs.json";
import {
  LOOSE_SPOTS,
  SPOT_IDS,
  SPOT_NAMES,
  SPOT_RULES,
  isSpotId,
} from "./spots";

describe("SPOT_IDS", () => {
  it("lists the 8 spots, back to front", () => {
    expect(SPOT_IDS).toEqual(catalogs.spots.map(({ id }) => id));
  });
});

describe("SPOT_RULES", () => {
  it("has the walls and the floor hold something, and the rest optional", () => {
    expect(Object.entries(SPOT_RULES)).toEqual(
      catalogs.spots.map(({ id, must }) => [id, { must }]),
    );
  });
});

describe("LOOSE_SPOTS", () => {
  it("lists the 6 spots that may be bare, back to front", () => {
    expect(LOOSE_SPOTS).toEqual([
      "window",
      "hanging",
      "above",
      "rug",
      "big",
      "corner",
    ]);
  });
});

describe("SPOT_NAMES", () => {
  it("names each spot as pinned", () => {
    expect(Object.entries(SPOT_NAMES)).toEqual(
      catalogs.spots.map(({ id, name }) => [id, name]),
    );
  });
});

describe("isSpotId", () => {
  it.each(SPOT_IDS)("takes %s", (id) => {
    expect(isSpotId(id)).toBe(true);
  });

  it.each(["ceiling", "Walls", "toString", "", 0, null])(
    "refuses %j",
    (value) => {
      expect(isSpotId(value)).toBe(false);
    },
  );
});
