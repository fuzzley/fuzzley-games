import { lookWords } from "../../rules/look/look_words";
import { lookOf } from "../../testing/looks";
import { dressingPanel } from "./panel_words";

describe("dressingPanel", () => {
  it("says the dressing room, its name and the stage's line, with Looks and Picture and no Dress up", () => {
    const look = lookOf({ hat: "crown" });

    expect(dressingPanel(look)).toEqual({
      place: "Dressing room",
      name: "Anything goes",
      line: lookWords(look),
      dressUp: false,
      looks: true,
      picture: true,
    });
  });
});
