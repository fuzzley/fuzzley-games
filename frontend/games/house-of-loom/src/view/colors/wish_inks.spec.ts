import { referencePalette } from "../../testing/reference_palette";
import { wishInks } from "./wish_inks";

describe("wishInks", () => {
  it("fills a granted wish's mark with the palette's good", () => {
    const light = referencePalette("light");

    expect(wishInks(light).granted).toBe(light.good);
  });

  it("draws the check white where the accent's words are white", () => {
    const light = referencePalette("light");

    expect(wishInks({ ...light, onAccent: 0xffffff }).onGranted).toBe(0xffffff);
  });

  it("draws the check in the page's color where the accent's words are dark", () => {
    const dark = referencePalette("dark");

    expect(wishInks({ ...dark, onAccent: 0x101826 }).onGranted).toBe(dark.page);
  });
});
