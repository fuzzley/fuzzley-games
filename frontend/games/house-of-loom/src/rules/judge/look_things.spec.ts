import { lookOf } from "../../testing/looks";
import { dyesShown, thingsWorn } from "./look_things";

describe("thingsWorn", () => {
  it("lists the things in a look's slots, in their order, then its clingers, each with the dye it comes in and its styles", () => {
    const look = lookOf({
      seat: "cushion",
      hat: "beanie",
      clingers: ["star"],
    });

    expect(thingsWorn(look)).toStrictEqual([
      { id: "beanie", dye: "coral", styles: ["cozy", "sporty"] },
      { id: "cushion", dye: "coral", styles: ["cozy"] },
      { id: "star", dye: "gold", styles: ["starry"] },
    ]);
  });

  it("gives a thing the dye it was given", () => {
    const look = lookOf({ neck: { id: "scarf", dye: "teal" } });

    expect(thingsWorn(look)).toStrictEqual([
      { id: "scarf", dye: "teal", styles: ["cozy"] },
    ]);
  });

  it("lists each kind of clinger once, in the dye the first of its kind shows", () => {
    const look = lookOf({
      clingers: [{ id: "bow", dye: "blue" }, "leaf", "bow"],
    });

    expect(thingsWorn(look)).toStrictEqual([
      { id: "bow", dye: "blue", styles: ["fancy", "silly"] },
      { id: "leaf", dye: "green", styles: ["garden"] },
    ]);
  });

  it("lists nothing for a look that wears nothing", () => {
    expect(thingsWorn(lookOf({ dye: "gold", charge: 3 }))).toStrictEqual([]);
  });
});

describe("dyesShown", () => {
  it("shows the fur's dye, and each thing's, every clinger's too", () => {
    const look = lookOf({
      dye: "lime",
      hat: { id: "beanie", dye: "teal" },
      clingers: ["leaf", { id: "leaf", dye: "pink" }],
    });

    expect(dyesShown(look)).toStrictEqual(["lime", "teal", "green", "pink"]);
  });

  it("shows a pattern's second dye", () => {
    const look = lookOf({ dye: "gold", pattern: "stripes", second: "violet" });

    expect(dyesShown(look)).toStrictEqual(["gold", "violet"]);
  });

  it("shows Cotton white for a pattern given no second dye", () => {
    const look = lookOf({ dye: "gold", pattern: "dipped" });

    expect(dyesShown(look)).toStrictEqual(["gold", "cotton"]);
  });

  it("hides the second dye of plain fur", () => {
    const look = lookOf({ dye: "gold", pattern: "plain", second: "violet" });

    expect(dyesShown(look)).toStrictEqual(["gold"]);
  });
});
