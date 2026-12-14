import { PINNED_TIMING, type Timing } from "../timing";
import { reckonedWith } from "./events";

/** A timing the debug menu might tune, its entry far from the pinned one's. */
const TUNED: Timing = { ...PINNED_TIMING, entryMs: 400 };

describe("reckonedWith()", () => {
  it("reads the timing an event carries", () => {
    expect(reckonedWith({ timing: TUNED })).toBe(TUNED);
  });

  it("reads an event that carries none by the pinned timing", () => {
    expect(reckonedWith({})).toBe(PINNED_TIMING);
  });
});
