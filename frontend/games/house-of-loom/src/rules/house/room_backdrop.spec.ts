import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import type { House } from "./decor";
import { NEW_HOUSE } from "./new_house";
import { decorBehind } from "./room_backdrop";

/** The house as a game finds it, its bath done over with a lamp lit. */
const HOUSE: House = {
  ...NEW_HOUSE,
  bath: decorOf({
    walls: "dots",
    floor: "mat",
    corner: { id: "floorLamp", lit: true },
  }),
};

describe("decorBehind", () => {
  it("gives the room a look stands in, as the house has it, lamps lit", () => {
    const look = lookOf({ backdrop: "room:bath" });

    expect(decorBehind(look, HOUSE)).toBe(HOUSE.bath);
  });

  it("gives no room behind a look on a backdrop", () => {
    expect(decorBehind(lookOf({ backdrop: "space" }), HOUSE)).toBeNull();
  });
});
