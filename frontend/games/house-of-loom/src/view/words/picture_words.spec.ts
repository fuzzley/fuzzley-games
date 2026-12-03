import { decorWords } from "../../rules/house/decor_words";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { pictureWords } from "./picture_words";

/** A coral fuzzball in a sun hat and shades. */
const LOOK = lookOf({ dye: "coral", hat: "sunHat", glasses: "shades" });

describe("pictureWords", () => {
  it("says the look, as the stage's line does", () => {
    expect(pictureWords({ kind: "look", look: LOOK, house: NEW_HOUSE })).toBe(
      "A coral fuzzball, wearing: sun hat, sunglasses.",
    );
  });

  it("says the room being decorated, then the fuzzball standing in it", () => {
    const decor = NEW_HOUSE.parlor;

    expect(
      pictureWords({ kind: "room", room: "parlor", decor, look: LOOK }),
    ).toBe(
      `${decorWords("parlor", decor)} A coral fuzzball, wearing: sun hat, sunglasses.`,
    );
  });
});
