import { AT_REST, EASINGS } from "./moment";

describe("EASINGS", () => {
  it("lists the linear and curved easings in order", () => {
    expect(EASINGS).toEqual([
      "linear",
      "out",
      "in",
      "inOut",
      "bump",
      "wobble",
      "settle",
      "wobbleTwice",
    ]);
  });
});

describe("AT_REST", () => {
  it("stands each track property at its neutral transform and full opacity", () => {
    expect(AT_REST).toEqual({
      x: 0,
      y: 0,
      scale: 1,
      squash: 1,
      widen: 1,
      turn: 0,
      fade: 0,
    });
  });
});
