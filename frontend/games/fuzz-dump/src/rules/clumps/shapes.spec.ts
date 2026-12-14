import { ARRIVALS, SHAPES, SHAPE_IDS } from "./shapes";
import { boxPictureOf } from "./testing/box_picture";

describe("SHAPES", () => {
  it("draws each shape in its box as the sketch does, in the sketch's kind", () => {
    const drawn = SHAPE_IDS.map((id) => ({
      id,
      kind: SHAPES[id].kind,
      picture: boxPictureOf(SHAPES[id].cells, SHAPES[id].box),
    }));

    expect(drawn).toEqual([
      { id: "stick-3", kind: "green", picture: ["...", "###", "..."] },
      {
        id: "stick-4",
        kind: "green",
        picture: ["....", "####", "....", "...."],
      },
      { id: "elbow", kind: "red", picture: ["#.", "##"] },
      { id: "square", kind: "pink", picture: ["##", "##"] },
      { id: "tee", kind: "amber", picture: [".#.", "###", "..."] },
      { id: "hook-right", kind: "violet", picture: ["..#", "###", "..."] },
      { id: "hook-left", kind: "violet", picture: ["#..", "###", "..."] },
      { id: "zigzag-right", kind: "blue", picture: [".##", "##.", "..."] },
      { id: "zigzag-left", kind: "blue", picture: ["##.", ".##", "..."] },
    ]);
  });

  it("keeps each shape under its own id", () => {
    expect(SHAPE_IDS.filter((id) => SHAPES[id].id !== id)).toEqual([]);
  });

  it("gives each shape its fuzzballs on squares of their own", () => {
    const crowded = SHAPE_IDS.filter((id) => {
      const { cells } = SHAPES[id];
      const squares = new Set(cells.map(({ x, y }) => `${x} ${y}`));
      return squares.size !== cells.length;
    });

    expect(crowded).toEqual([]);
  });
});

describe("ARRIVALS", () => {
  it("brings every shape into the crowd once", () => {
    expect(ARRIVALS.flat().sort()).toEqual([...SHAPE_IDS].sort());
  });
});
