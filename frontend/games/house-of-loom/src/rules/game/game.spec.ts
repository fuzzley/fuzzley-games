import { designPart, idsIn } from "../../testing/design_files";
import { FUR_PARTS } from "./game";

/** The house's word for each of the sketch's fur's parts, its color the dye and its static the charge. */
const OUR_WORD: Readonly<Record<string, string>> = {
  color: "dye",
  static: "charge",
};

describe("FUR_PARTS", () => {
  it("lists the parts of the sketch's fur's shelf, in its order, in the house's words", () => {
    const fur = designPart(
      "sketch/room/screen.mjs",
      "export const TABS",
      "  },",
    );

    expect(FUR_PARTS).toEqual(
      idsIn(fur)
        .filter((id) => id !== "fur")
        .map((id) => OUR_WORD[id] ?? id),
    );
  });
});
