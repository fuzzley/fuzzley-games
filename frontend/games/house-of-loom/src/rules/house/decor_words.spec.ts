import { designCall } from "../../testing/design_files";
import { decorOf } from "../../testing/rooms";
import { ROOMS, ROOM_IDS } from "../catalog/rooms";
import { decorWords, spotWords } from "./decor_words";

/** The parlor as a game finds it, its hanging lamp lit. */
const PARLOR = decorOf({
  ...ROOMS.parlor.decor,
  above: { id: "pendant", lit: true },
});

describe("spotWords", () => {
  it.each([
    ["rug", "Rug: Braided rug, Coral"],
    ["above", "Above: Hanging lamp, Gold, lit"],
    ["corner", "Corner: Floor lamp, Gold"],
    ["hanging", "Wall: Portrait, Gold"],
    ["big", "Furniture: Sofa, Teal"],
    ["walls", "Walls: Striped walls, Teal"],
  ] as const)("says the parlor's %s holds %j", (spot, words) => {
    expect(spotWords(PARLOR, spot)).toBe(words);
  });

  it("says a bare spot holds nothing", () => {
    expect(spotWords(ROOMS.guestRoom.decor, "corner")).toBe("Corner: nothing");
  });

  it("says the dye a thing was given", () => {
    const decor = decorOf({
      walls: { id: "paint", dye: "cotton" },
      floor: "boards",
    });

    expect(spotWords(decor, "walls")).toBe(
      "Walls: Painted walls, Cotton white",
    );
  });
});

describe("decorWords", () => {
  it.each(ROOM_IDS)(
    "says what the %s holds as it starts, as the design does",
    async (room) => {
      const { name, decor } = ROOMS[room];
      const words = await designCall("art/room.mjs", "decorWords", name, decor);

      expect(decorWords(room, decor)).toBe(words);
    },
  );

  it("says what a room holds, back to front", () => {
    const decor = decorOf({
      walls: "dots",
      floor: "mat",
      rug: "starRug",
      corner: "jackLantern",
    });

    expect(decorWords("kitchen", decor)).toBe(
      "The kitchen: dotted walls, woven mat, star rug, jack-o'-lantern.",
    );
  });
});
