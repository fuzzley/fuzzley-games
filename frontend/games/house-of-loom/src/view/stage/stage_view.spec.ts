import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { decorOnStage } from "./stage_view";

describe("decorOnStage", () => {
  it("finds the room being decorated", () => {
    const decor = decorOf({ walls: "paint", floor: "boards" });

    expect(
      decorOnStage({ kind: "room", room: "bath", decor, look: lookOf({}) }),
    ).toBe(decor);
  });

  it("finds the room of the house a look stands in", () => {
    expect(
      decorOnStage({
        kind: "look",
        look: lookOf({ backdrop: "room:kitchen" }),
        house: NEW_HOUSE,
      }),
    ).toBe(NEW_HOUSE.kitchen);
  });

  it("finds no room where a look stands on a backdrop", () => {
    expect(
      decorOnStage({
        kind: "look",
        look: lookOf({ backdrop: "beach" }),
        house: NEW_HOUSE,
      }),
    ).toBeNull();
  });
});
