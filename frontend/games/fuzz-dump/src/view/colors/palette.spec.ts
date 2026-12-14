import { trayPalette } from "./palette";

describe("trayPalette", () => {
  it("draws the tray in the panel, and its wall in text at 20% over it, as numbers", () => {
    expect(trayPalette({ panel: "#ffffff", text: "#000000" })).toEqual({
      tray: 0xffffff,
      wall: 0xcccccc,
    });
  });
});
