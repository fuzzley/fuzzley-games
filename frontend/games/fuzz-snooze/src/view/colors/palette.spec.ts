import { skyPalette } from "./palette";

describe("skyPalette", () => {
  it("draws the sky in the panel, and its edge in the text at 20% over it, as numbers", () => {
    expect(skyPalette({ panel: "#ffffff", text: "#000000" })).toEqual({
      ground: 0xffffff,
      edge: 0xcccccc,
    });
  });
});
