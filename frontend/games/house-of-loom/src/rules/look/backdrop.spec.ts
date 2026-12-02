import { lookOf } from "../../testing/looks";
import { standOn } from "./backdrop";

describe("standOn", () => {
  it("stands a look on a backdrop", () => {
    expect(standOn(lookOf({ hat: "sunHat" }), "beach")).toEqual({
      look: lookOf({ hat: "sunHat", backdrop: "beach" }),
      change: { kind: "backdrop", was: "plain", is: "beach" },
    });
  });

  it("stands a look in a room of the house", () => {
    expect(standOn(lookOf({ backdrop: "snow" }), "room:parlor")?.look).toEqual(
      lookOf({ backdrop: "room:parlor" }),
    );
  });

  it("changes nothing where the look stands there already", () => {
    expect(standOn(lookOf({ backdrop: "room:bath" }), "room:bath")).toBeNull();
  });

  it("leaves the look it is handed as it was", () => {
    const look = lookOf({ backdrop: "party" });
    const before = structuredClone(look);

    standOn(look, "space");

    expect(look).toEqual(before);
  });
});
