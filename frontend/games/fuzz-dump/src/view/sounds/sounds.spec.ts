import { SOUNDS } from "./sounds";

describe("SOUNDS", () => {
  it("names the design's 29 sounds, each once", () => {
    expect({ names: SOUNDS.length, distinct: new Set(SOUNDS).size }).toEqual({
      names: 29,
      distinct: 29,
    });
  });
});
