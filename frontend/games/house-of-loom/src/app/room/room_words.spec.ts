import { DYE_NAMES } from "../../rules/catalog/dyes";
import { ROOM_THINGS } from "../../rules/catalog/room_things";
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
      expect(roomWords(spot, DECOR).title).toBeNull();
    },
  );

  it("offers to dye the thing in a spot, by the dye it shows", () => {
    const coral = decorOf({
      walls: "paint",
      floor: "boards",
      rug: { id: "braided", dye: "coral" },
    });

    expect(roomWords("rug", coral).dye).toEqual({
      id: "coral",
      name: "Coral",
      label: "Braided rug color",
    });
  });

  it("offers to dye the walls, in their own dye where they were given none", () => {
    expect(roomWords("walls", DECOR).dye).toEqual({
      id: ROOM_THINGS.paint.dye,
      name: DYE_NAMES[ROOM_THINGS.paint.dye],
      label: "Painted walls color",
    });
  });

  it("offers no swatches for a bare spot", () => {
    expect(roomWords("corner", DECOR).dye).toBeNull();
  });
});
