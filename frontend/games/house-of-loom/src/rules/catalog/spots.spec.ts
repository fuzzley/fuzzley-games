import { isRecord } from "@fz/core/json";
import { designExport, designPart } from "../../testing/design_files";
import {
  LOOSE_SPOTS,
  SPOT_IDS,
  SPOT_NAMES,
  SPOT_RULES,
  isSpotId,
} from "./spots";

/** The design's spots, each its id and whether it must hold something, back to front. */
const DESIGN_SPOTS = [
  ...designPart("art/room-plan.mjs", "export const SPOTS", "});").matchAll(
    /^ {2}(\w+): \{.*must: (true|false) \}/gm,
  ),
].map(([, id, must]) => [id, { must: must === "true" }]);

describe("SPOT_IDS", () => {
  it("lists the design's 8 spots, back to front", () => {
    expect(SPOT_IDS).toEqual(DESIGN_SPOTS.map(([id]) => id));
  });
});

describe("SPOT_RULES", () => {
  it("has the walls and the floor hold something, as the design's spots do", () => {
    expect(Object.entries(SPOT_RULES)).toEqual(DESIGN_SPOTS);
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
  it("names each spot as the design does", async () => {
    const spots = await designExport("art/room-plan.mjs", "SPOTS");
    const names = Object.entries(isRecord(spots) ? spots : {}).map(
      ([id, spot]) => [id, isRecord(spot) ? spot["name"] : undefined],
    );

    expect(Object.entries(SPOT_NAMES)).toEqual(names);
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
