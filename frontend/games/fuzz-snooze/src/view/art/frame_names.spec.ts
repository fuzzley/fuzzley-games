import {
  BODIES,
  type BodyFrame,
  FULL_LIFT,
  YOUR_FURS,
  bodyFrameOf,
} from "./frame_names";

describe("BODIES", () => {
  it.each(YOUR_FURS)(
    "raises your fur step %i of 7 of the way to its full lift",
    (step) => {
      expect(BODIES.you[step]?.lift).toBeCloseTo((FULL_LIFT * step) / 7);
    },
  );
});

describe("bodyFrameOf", () => {
  it.each<[lift: number, frame: BodyFrame]>([
    [0, "you-0"],
    [0.1, "you-0"],
    [0.13, "you-1"],
    [FULL_LIFT, "you-7"],
    [3, "you-7"],
  ])("shows you at a lift of %f as %s, the nearest baked", (lift, frame) => {
    expect(bodyFrameOf("you", lift)).toBe(frame);
  });

  it.each<[lift: number, frame: BodyFrame]>([
    [0, "deep-rest"],
    [0.45, "deep-raised"],
    [0.7, "deep-raised"],
    [1.5, "deep-woken"],
  ])("shows a sleeper at a lift of %f as %s", (lift, frame) => {
    expect(bodyFrameOf("deep", lift)).toBe(frame);
  });
});
