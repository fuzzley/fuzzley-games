import { designPart } from "../../testing/design_files";
import { FACES } from "./faces";

describe("FACES", () => {
  it("lists the design's 7 faces, in its order", () => {
    const design = designPart("art/doll.mjs", "export const FACES", "]);");

    expect(FACES).toEqual(
      [...design.matchAll(/"(\w+)"/g)].map(([, face]) => face),
    );
  });
});
