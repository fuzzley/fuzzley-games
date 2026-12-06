import { CHANNELS, EASINGS } from "./timeline";

/** Pinned easing names in order. */
const PINNED_EASINGS = [
  "linear",
  "out",
  "in",
  "in-out",
  "back",
  "spring",
] as const;

/** Pinned sprite animation channels in order. */
const PINNED_CHANNELS = [
  "x",
  "y",
  "leanX",
  "leanY",
  "scaleX",
  "scaleY",
  "rotation",
  "fade",
  "lift",
  "lookX",
  "lookY",
  "glow",
  "furIn",
  "raise",
  "wobble",
] as const;

describe("EASINGS", () => {
  it("names every pinned easing in order", () => {
    expect(EASINGS).toEqual(PINNED_EASINGS);
  });
});

describe("CHANNELS", () => {
  it("names every pinned animated sprite channel in order", () => {
    expect(CHANNELS).toEqual(PINNED_CHANNELS);
  });
});
