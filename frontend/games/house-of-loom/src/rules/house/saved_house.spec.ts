import { decorOf } from "../../testing/rooms";
import { ROOMS } from "../catalog/rooms";
import type { House } from "./decor";
import { NEW_HOUSE } from "./new_house";
import { readHouse } from "./saved_house";

/** The house as a game finds it, its parlor done up and its lamps lit. */
const DONE_UP: House = {
  ...NEW_HOUSE,
  parlor: decorOf({
    walls: { id: "dots", dye: "gold" },
    floor: "carpet",
    window: "moonWindow",
    hanging: { id: "clock", dye: "pink" },
    above: { id: "chandelier", lit: true },
    rug: "starRug",
    big: { id: "bed", dye: "teal" },
    corner: { id: "jackLantern", dye: "lime", lit: true },
  }),
};

/** Returns a value as storage hands it back: written as JSON and read again. */
function storedAs(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** Returns the house read back with the parlor kept as written. */
function withParlor(parlor: unknown): House {
  return readHouse(storedAs({ ...NEW_HOUSE, parlor }));
}

describe("readHouse", () => {
  it("reads back the house as it was kept, every lamp lit as it was", () => {
    expect(readHouse(storedAs(DONE_UP))).toStrictEqual(DONE_UP);
  });

  it.each([[null], ["house"], [7], [[]]])(
    "reads %j as the house a game finds",
    (value) => {
      expect(readHouse(value)).toStrictEqual(NEW_HOUSE);
    },
  );

  it("reads a room it lacks, or can't read, as the room starts", () => {
    const { bath: _gone, ...rest } = DONE_UP;

    const house = readHouse(storedAs({ ...rest, kitchen: "tiles" }));

    expect(house).toStrictEqual({
      ...DONE_UP,
      bath: ROOMS.bath.decor,
      kitchen: ROOMS.kitchen.decor,
    });
  });

  it("leaves out a room the house has none of", () => {
    const house = readHouse(storedAs({ ...NEW_HOUSE, attic: NEW_HOUSE.bath }));

    expect(Object.keys(house)).toEqual(Object.keys(NEW_HOUSE));
  });

  it.each([
    ["a thing the catalog lacks", { id: "piano" }],
    ["another spot's thing", { id: "sofa" }],
    ["no thing", { dye: "gold" }],
    ["a thing not written as one", "shag"],
  ])("leaves a spot bare for %s", (_, rug) => {
    const parlor = { ...ROOMS.parlor.decor, rug };

    expect(withParlor(parlor).parlor.rug).toBeUndefined();
  });

  it.each([
    ["walls", { id: "piano" }],
    ["walls", { id: "boards" }],
    ["floor", { id: "dots" }],
    ["floor", null],
  ] as const)(
    "puts back the %s the room starts with for %j",
    (spot, placed) => {
      const parlor = { ...DONE_UP.parlor, [spot]: placed };

      expect(withParlor(parlor).parlor[spot]).toStrictEqual(
        ROOMS.parlor.decor[spot],
      );
    },
  );

  it.each([
    ["a dye the catalog lacks", "mauve"],
    ["the thing's own dye", "teal"],
  ])("leaves out %s", (_, dye) => {
    const parlor = { ...ROOMS.parlor.decor, big: { id: "sofa", dye } };

    expect(withParlor(parlor).parlor.big).toStrictEqual({ id: "sofa" });
  });

  it("leaves out the light of a thing with none", () => {
    const parlor = { ...ROOMS.parlor.decor, big: { id: "sofa", lit: true } };

    expect(withParlor(parlor).parlor.big).toStrictEqual({ id: "sofa" });
  });

  it.each(["yes", false, 1])(
    "reads a lamp's light kept as %j as off",
    (lit) => {
      const parlor = {
        ...ROOMS.parlor.decor,
        corner: { id: "floorLamp", lit },
      };

      expect(withParlor(parlor).parlor.corner).toStrictEqual({
        id: "floorLamp",
      });
    },
  );
});
