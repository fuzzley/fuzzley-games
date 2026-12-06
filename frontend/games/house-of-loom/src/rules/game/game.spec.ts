import { playing } from "../../testing/visits";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { gameBegun } from "./act";
import { FUR_PARTS, requestInPlay } from "./game";

describe("FUR_PARTS", () => {
  it("lists the 4 parts of the fur shelf in order", () => {
    expect(FUR_PARTS).toEqual(["cut", "dye", "pattern", "charge"]);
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
