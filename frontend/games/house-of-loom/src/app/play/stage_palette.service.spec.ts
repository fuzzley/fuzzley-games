import { TestBed } from "@angular/core/testing";
import { cssHex } from "@fz/phaser/color";
import { ThemeService } from "@fz/ui/theme";
import { paintRoles } from "@fz/style/testing";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { STAGE_ROLES, stagePalette } from "../../view/colors/palette";
import { houseButtonInks } from "../../view/colors/house_button";
import { paddingOf, threadOf, weaveInkOf } from "../../view/colors/thread";
import { wishInks } from "../../view/colors/wish_inks";
import { LOAD_VIEW_KIT } from "../tokens";
import { GameService } from "./game.service";
import { StagePaletteService } from "./stage_palette.service";
import { VIEW_KIT } from "./view_kit";
import { ViewKitService } from "./view_kit.service";

/** Returns the service in a page painted in a dark palette, the view's parts arrived unless they're still loading. */
async function palettesIn(
  kit: "arrived" | "loading" = "arrived",
): Promise<StagePaletteService> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  if (kit === "loading") {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) },
      ],
    });
  } else {
    await TestBed.inject(ViewKitService).arrived;
  }
  return TestBed.inject(StagePaletteService);
}

describe("StagePaletteService", () => {
  it("holds the stage's colors in the page's palette", async () => {
    const palettes = await palettesIn();

    const palette = palettes.paletteOf(VIEW_KIT)();

    expect(palette).toStrictEqual(
      stagePalette(MIDNIGHT_ROLES, TestBed.inject(ThemeService).mode()),
    );
  });

  it("hands every caller the same palette", async () => {
    const palettes = await palettesIn();

    const again = palettes.paletteOf(VIEW_KIT);

    expect(again).toBe(palettes.paletteOf(VIEW_KIT));
  });

  it("sews the felt in the thread of the fuzzball's dye, and pads it and prints the page's weave in the palette's colors", async () => {
    const palettes = await palettesIn();

    const felt = palettes.felt();

    const palette = stagePalette(
      MIDNIGHT_ROLES,
      TestBed.inject(ThemeService).mode(),
    );
    const { stitch, felt: trim, tint } = threadOf(palette, palette.dyes.blue);
    const { raised, main } = paddingOf(palette);
    expect(felt).toEqual({
      thread: cssHex(stitch),
      threadFelt: cssHex(trim),
      threadTint: cssHex(tint),
      padded: cssHex(raised),
      paddedMain: cssHex(main),
      weave: cssHex(weaveInkOf(palette)),
    });
  });

  it("keeps the felt's colors through a tap that leaves the dye", async () => {
    const palettes = await palettesIn();
    const before = palettes.felt();

    TestBed.inject(GameService).play({ kind: "step" });

    expect(palettes.felt()).toBe(before);
  });

  it("follows the fuzzball as it is dyed", async () => {
    const palettes = await palettesIn();

    TestBed.inject(GameService).play({ kind: "dye", id: "teal" });

    const palette = palettes.paletteOf(VIEW_KIT)();
    expect(palettes.felt()?.thread).toBe(
      cssHex(threadOf(palette, palette.dyes.teal).stitch),
    );
  });

  it("sews nothing while the view's parts load", async () => {
    const palettes = await palettesIn("loading");

    expect(palettes.felt()).toBeNull();
  });

  it("draws a granted wish's mark in the palette's colors for it", async () => {
    const palettes = await palettesIn();

    const wish = palettes.wish();

    const { granted, onGranted } = wishInks(
      stagePalette(MIDNIGHT_ROLES, TestBed.inject(ThemeService).mode()),
    );
    expect(wish).toEqual({
      granted: cssHex(granted),
      onGranted: cssHex(onGranted),
    });
  });

  it("draws no granted wish's mark while the view's parts load", async () => {
    const palettes = await palettesIn("loading");

    expect(palettes.wish()).toBeNull();
  });

  it("draws House in the palette's berry", async () => {
    const palettes = await palettesIn();

    const house = palettes.houseButton();

    const { face, edge, icon } = houseButtonInks(
      TestBed.inject(ThemeService).mode(),
    );
    expect(house).toEqual({
      face: cssHex(face),
      edge: cssHex(edge),
      icon: cssHex(icon),
    });
  });

  it("draws House in no colors of its own while the view's parts load", async () => {
    const palettes = await palettesIn("loading");

    expect(palettes.houseButton()).toBeNull();
  });
});
