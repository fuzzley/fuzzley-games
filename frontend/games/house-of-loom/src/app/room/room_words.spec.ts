import { decorOf } from "../../testing/rooms";
import { NOTHING_HERE, roomWords } from "./room_words";

/** A room with a braided rug and nothing in its corner. */
const DECOR = decorOf({ walls: "paint", floor: "boards", rug: "braided" });

describe("roomWords", () => {
  it("names the thing in a spot and its styles", () => {
    expect(roomWords("rug", DECOR).title).toEqual({
      name: "Braided rug",
      styles: "Garden",
    });
  });

  it("says there is nothing in a bare spot", () => {
    expect(roomWords("corner", DECOR).title).toEqual({
      name: NOTHING_HERE,
      styles: "",
    });
  });

  it.each(["walls", "floor"] as const)(
    "says no title over the %s, whose tab's spots take that row",
    (spot) => {
      expect(roomWords(spot, DECOR)).toEqual({
        title: null,
        line: null,
        dye: null,
        shake: false,
      });
    },
  );
});
