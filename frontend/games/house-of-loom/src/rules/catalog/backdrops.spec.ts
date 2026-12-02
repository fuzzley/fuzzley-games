import { isRecord } from "@fz/core/json";
import { designModule, designPart, idsIn } from "../../testing/design_files";
import { BACKDROPS, BACKDROP_IDS, isBackdropId } from "./backdrops";

/** Returns the backdrops the design's art/backdrops.mjs lists, in its order, each with its id, its name and its styles. */
async function designBackdrops(): Promise<readonly unknown[]> {
  const { BACKDROPS: backdrops } = await designModule("art/backdrops.mjs");
  if (!isRecord(backdrops)) return [];
  return Object.values(backdrops).map((backdrop) =>
    isRecord(backdrop)
      ? {
          id: backdrop["id"],
          name: backdrop["name"],
          styles: backdrop["styles"],
        }
      : backdrop,
  );
}

describe("BACKDROP_IDS", () => {
  it("lists the design's 9 backdrops, in a shelf's order", () => {
    expect(BACKDROP_IDS).toEqual(
      idsIn(
        designPart("art/backdrops.mjs", "const LIST", "export const BACKDROPS"),
      ),
    );
  });
});

describe("BACKDROPS", () => {
  it("lists each backdrop as the design does, with its name and its styles", async () => {
    const backdrops = await designBackdrops();

    expect(Object.values(BACKDROPS)).toEqual(backdrops);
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
