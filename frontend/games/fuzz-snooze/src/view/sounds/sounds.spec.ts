import { SOUNDS } from "./sounds";

describe("SOUNDS", () => {
  it("names the design's 29 sounds, once each", () => {
    expect(new Set(SOUNDS).size).toBe(29);
    expect(SOUNDS).toHaveLength(29);
  });
});
