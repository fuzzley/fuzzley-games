import { polygon } from "@fz/phaser/shapes";
import { boltMark } from "./symbols";

describe("boltMark", () => {
  it("draws the lightning bolt about a middle, reaching half its height up and down", () => {
    expect(boltMark({ x: 100, y: 50 }, 10, { color: 7 })).toEqual(
      polygon(
        [
          { x: 99.2, y: 40 },
          { x: 105, y: 40 },
          { x: 101.4, y: 48 },
          { x: 106.2, y: 48 },
          { x: 97, y: 60 },
          { x: 99.6, y: 51.2 },
          { x: 94.4, y: 51.2 },
        ],
        { color: 7 },
      ),
    );
  });
});
