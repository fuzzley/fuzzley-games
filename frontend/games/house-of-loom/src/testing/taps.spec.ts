import { lookOf } from "./looks";
import { tapOn } from "./taps";

describe("tapOn", () => {
  it("shows each look written short in full, in no room", () => {
    const stage = tapOn({}, { hat: "beanie" });

    expect([stage.was, stage.is]).toEqual([
      { look: lookOf({}), decor: undefined },
      { look: lookOf({ hat: "beanie" }), decor: undefined },
    ]);
  });

  it("taps on no tile unless given one", () => {
    expect(tapOn({}, {}).tile).toBeUndefined();
  });

  it("takes a tile where given", () => {
    expect(tapOn({}, {}, { tile: [10, 20] }).tile).toEqual([10, 20]);
  });

  it("ends no hold unless given the charge one left", () => {
    expect(tapOn({}, {}).held).toBeUndefined();
  });

  it("takes the charge a hold left where given", () => {
    expect(tapOn({}, {}, { held: 2.4 }).held).toBe(2.4);
  });
});
