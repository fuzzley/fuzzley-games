import { designPart, idsIn } from "../../testing/design_files";
import { playing } from "../../testing/visits";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { gameBegun } from "./act";
import { FUR_PARTS, requestInPlay } from "./game";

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

describe("requestInPlay", () => {
  it("returns the request in play", () => {
    expect(requestInPlay(playing("request:first-customer"))).toEqual({
      visit: "request:first-customer",
      arrived: BARE,
    });
  });

  it("returns none while a guest is in play", () => {
    expect(requestInPlay(playing("guest:first-guest"))).toBeUndefined();
  });

  it("returns none where no visit is in play", () => {
    expect(requestInPlay(gameBegun(NEW_HOUSE))).toBeUndefined();
  });
});
