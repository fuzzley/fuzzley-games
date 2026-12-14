import { SHARED_EASE } from "./easing";

describe("SHARED_EASE", () => {
  it.each([0, 0.3, 0.5, 1])(
    "moves linear a straight line, as far through its way at %f",
    (done) => {
      expect(SHARED_EASE.linear(done)).toBe(done);
    },
  );

  it.each([
    [0.5, 0.875],
    [0.25, 0.578125],
    [0.75, 0.984375],
  ])(
    "moves out on a cubic curve, fast then slowing: at %f, %f",
    (done, share) => {
      expect(SHARED_EASE.out(done)).toBe(share);
    },
  );

  it.each(Object.entries(SHARED_EASE))(
    "moves %s from its start to its end",
    (_, ease) => {
      expect([ease(0), ease(1)]).toEqual([0, 1]);
    },
  );
});
