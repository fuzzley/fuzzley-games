import { pageRoomOf } from "./page_room";

describe("pageRoomOf", () => {
  it.each([
    ["the design's phone's shelf", 366, 90, 4, { columns: 4, rows: 1 }],
    [
      "a shelf under the stage with 2 rows' room",
      366,
      179,
      4,
      { columns: 4, rows: 2 },
    ],
    ["the design's desk's shelf", 308, 414, 1, { columns: 3, rows: 4 }],
    ["a phone 320 wide", 296, 68, 4, { columns: 4, rows: 1 }],
    ["a tablet held upright", 744, 210, 4, { columns: 7, rows: 2 }],
  ])("lays %s out as its tiles fit", (_, width, height, least, room) => {
    expect(pageRoomOf(width, height, least)).toEqual(room);
  });

  it("lays as many columns as keep a tile 100px across where the page asks for none", () => {
    expect(pageRoomOf(296, 100).columns).toBe(3);
  });

  it("lays as many more columns as keep a row in a room shorter than a tile, as a phone on its side's", () => {
    expect(pageRoomOf(308, 66)).toEqual({ columns: 5, rows: 1 });
  });

  it("keeps a tile a finger's tap across however short its room", () => {
    expect(pageRoomOf(308, 20).columns).toBe(6);
  });

  it("keeps a tile a finger's tap across in a room too short for even what stands over the tiles", () => {
    expect(pageRoomOf(308, -40).columns).toBe(6);
  });

  it("keeps a tile as large as the page asks however short its room", () => {
    expect(pageRoomOf(312, 20, 4, 72).columns).toBe(4);
  });

  it("keeps a row where too little room is left for one", () => {
    expect(pageRoomOf(366, 20).rows).toBe(1);
  });

  it("lays 4 rows at the most", () => {
    expect(pageRoomOf(308, 2000).rows).toBe(4);
  });

  it("takes a row whose room a layout's rounding left a pixel short", () => {
    expect(pageRoomOf(366, 178.4).rows).toBe(2);
  });
});
