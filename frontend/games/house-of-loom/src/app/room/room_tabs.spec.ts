import { SPOT_IDS } from "../../rules/catalog/spots";
import { ROOM_TABS } from "./room_tabs";

describe("ROOM_TABS", () => {
  it("stands the design's 7 tabs in its order", () => {
    expect(ROOM_TABS.map(({ name }) => name)).toEqual([
      "Walls",
      "Rug",
      "Window",
      "Wall",
      "Furniture",
      "Corner",
      "Above",
    ]);
  });

  it("holds each spot of a room once", () => {
    const held = ROOM_TABS.flatMap(({ parts }) => parts.map(({ id }) => id));

    expect([...held].sort()).toEqual([...SPOT_IDS].sort());
  });

  it("names the walls' tab's spots as the design does", () => {
    expect(ROOM_TABS[0].parts.map(({ name }) => name)).toEqual([
      "Walls",
      "Floor",
    ]);
  });
});
