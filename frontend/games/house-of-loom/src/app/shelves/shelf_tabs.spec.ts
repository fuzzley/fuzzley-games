import { PARTS } from "../../rules/game/game";
import { SHELF_TABS } from "./shelf_tabs";

describe("SHELF_TABS", () => {
  it("stands the design's 7 tabs in its order", () => {
    expect(SHELF_TABS.map(({ name }) => name)).toEqual([
      "Fur",
      "Face",
      "Hats",
      "Glasses",
      "Neck",
      "Clingers",
      "Scene",
    ]);
  });

  it("holds each part of the shelves once", () => {
    const held = SHELF_TABS.flatMap(({ parts }) => parts.map(({ id }) => id));

    expect([...held].sort()).toEqual([...PARTS].sort());
  });

  it("names the fur's parts and the scene's as the design does", () => {
    expect(
      SHELF_TABS.filter(({ parts }) => parts.length > 1).map(({ parts }) =>
        parts.map(({ name }) => name),
      ),
    ).toEqual([
      ["Cut", "Color", "Pattern", "Static"],
      ["Seat", "Backdrop"],
    ]);
  });
});
