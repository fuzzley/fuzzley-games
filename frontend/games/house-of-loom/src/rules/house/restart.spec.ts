import { decorOf } from "../../testing/rooms";
import { restartRoom } from "./restart";

describe("restartRoom", () => {
  it("takes everything out but the walls and the floor, which keep their dyes", () => {
    const decor = decorOf({
      walls: { id: "stripes", dye: "gold" },
      floor: { id: "carpet", dye: "blue" },
      window: "moonWindow",
      above: { id: "pendant", lit: true },
      big: "bed",
    });
    const is = decorOf({
      walls: { id: "stripes", dye: "gold" },
      floor: { id: "carpet", dye: "blue" },
    });

    expect(restartRoom(decor)).toStrictEqual({
      decor: is,
      change: { kind: "decor", how: "restart", was: decor, is },
    });
  });

  it.each([
    ["window", "moonWindow"],
    ["hanging", "clock"],
    ["above", "pendant"],
    ["rug", "shag"],
    ["big", "sofa"],
    ["corner", "cactus"],
  ] as const)("takes out a thing in the %s alone", (spot, id) => {
    const decor = decorOf({ walls: "dots", floor: "mat", [spot]: id });

    expect(restartRoom(decor)?.decor).toStrictEqual(
      decorOf({ walls: "dots", floor: "mat" }),
    );
  });

  it("leaves a room with nothing but its walls and its floor as it was", () => {
    expect(restartRoom(decorOf({ walls: "dots", floor: "mat" }))).toBeNull();
  });

  it("leaves the room handed as it was", () => {
    const decor = decorOf({ walls: "paint", floor: "boards", rug: "shag" });
    const before = structuredClone(decor);

    restartRoom(decor);

    expect(decor).toStrictEqual(before);
  });
});
