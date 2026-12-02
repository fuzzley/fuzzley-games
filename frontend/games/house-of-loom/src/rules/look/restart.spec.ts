import { lookOf } from "../../testing/looks";
import { restart } from "./restart";

describe("restart", () => {
  it("takes off what is worn and what clings, and leaves the fur and the backdrop", () => {
    const look = lookOf({
      cut: "mohawk",
      dye: "gold",
      pattern: "tips",
      second: "teal",
      charge: 3,
      hat: "crown",
      seat: { id: "cloud", dye: "pink" },
      clingers: ["star", "moon"],
      backdrop: "space",
    });
    const is = lookOf({
      cut: "mohawk",
      dye: "gold",
      pattern: "tips",
      second: "teal",
      charge: 3,
      backdrop: "space",
    });

    expect(restart(look, undefined)).toEqual({
      look: is,
      change: { kind: "look", how: "restart", was: look, is },
    });
  });

  it("changes nothing where nothing is worn and nothing clings", () => {
    expect(restart(lookOf({ cut: "curly", charge: 0 }), undefined)).toBeNull();
  });

  it("puts a request's fuzzball back as it arrived", () => {
    const arrived = lookOf({ dye: "cocoa", hat: "partyHat" });
    const look = lookOf({ dye: "cocoa", hat: "partyHat", neck: "scarf" });

    expect(restart(look, arrived)?.look).toBe(arrived);
  });

  it("changes nothing where a request's fuzzball is as it arrived, its keys set in another order", () => {
    const arrived = lookOf({ dye: "cocoa", hat: "partyHat" });
    const look = {
      hat: { id: "partyHat" },
      ...lookOf({ dye: "cocoa" }),
    } as const;

    expect(restart(look, arrived)).toBeNull();
  });

  it("leaves the look it is handed as it was", () => {
    const look = lookOf({ hat: "crown", clingers: ["star"] });
    const before = structuredClone(look);

    restart(look, undefined);
    restart(look, lookOf({}));

    expect(look).toEqual(before);
  });
});
