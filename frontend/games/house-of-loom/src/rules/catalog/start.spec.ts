import { designJson } from "../../testing/design_files";
import { START, startOf } from "./start";
import start from "./start.json";

describe("start.json", () => {
  it("is the design's requests/start.json, as it is", () => {
    expect(start).toEqual(designJson("requests/start.json"));
  });
});

describe("START", () => {
  it("is what start.json names, in its order", () => {
    expect(START).toEqual(start);
  });

  it("starts a game with 53 of the wardrobe's 89 tiles and 54 of the 60 room things", () => {
    expect([START.things.length, START.roomThings.length]).toEqual([53, 54]);
  });
});

describe("startOf", () => {
  it("reads the tiles and the room things a file names, in its order", () => {
    expect(
      startOf({ things: ["cut:round", "beanie"], roomThings: ["sofa"] }),
    ).toEqual({ things: ["cut:round", "beanie"], roomThings: ["sofa"] });
  });

  it.each([
    ["a file that isn't a record", []],
    ["a key it reads none of", { things: [], roomThings: [], rooms: [] }],
    ["a tile the wardrobe lacks", { things: ["cape:red"], roomThings: [] }],
    ["a room thing the house lacks", { things: [], roomThings: ["beanie"] }],
    ["things that aren't a list", { things: "beanie", roomThings: [] }],
    ["no room things", { things: [] }],
    ["a tile named twice", { things: ["beanie", "beanie"], roomThings: [] }],
    ["a room thing named twice", { things: [], roomThings: ["bed", "bed"] }],
  ])("throws for %s", (_, file) => {
    expect(() => startOf(file)).toThrow(Error);
  });
});
