import { TestBed } from "@angular/core/testing";
import { recordOf } from "@fz/core/records";
import { ThemeService } from "@fz/ui/theme";
import { SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import { DARK_ART, LIGHT_ART, paintArt } from "../../testing/art_roles";
import { clumpImage } from "../../view/art/pictures";
import { artPalette } from "../../view/colors/art_palette";
import {
  type ClumpPictures,
  ClumpPicturesService,
} from "./clump_pictures.service";

/** Returns each shape's picture's address, or null where there are no pictures. */
function srcsOf(
  pictures: ClumpPictures | null,
): Readonly<Record<ShapeId, string>> | null {
  return pictures && recordOf(SHAPE_IDS, (shape) => pictures[shape].src);
}

afterEach(() => {
  Reflect.deleteProperty(document.documentElement.dataset, "theme");
});

describe("ClumpPicturesService", () => {
  it("draws each clump's picture in the palette on the page", () => {
    paintArt();

    const { pictures } = TestBed.inject(ClumpPicturesService);

    expect(srcsOf(pictures())).toEqual(
      recordOf(SHAPE_IDS, (shape) =>
        clumpImage(shape, artPalette(LIGHT_ART, "light")),
      ),
    );
  });

  it("sizes each picture by the squares its shape fills across and down", () => {
    paintArt();

    const { pictures } = TestBed.inject(ClumpPicturesService);

    expect(pictures()).toMatchObject({
      "stick-3": { across: 3, down: 1 },
      "stick-4": { across: 4, down: 1 },
      elbow: { across: 2, down: 2 },
      tee: { across: 3, down: 2 },
    });
  });

  it("draws the pictures anew as the player picks another palette", () => {
    paintArt();
    const { pictures } = TestBed.inject(ClumpPicturesService);
    pictures();

    TestBed.inject(ThemeService).select("midnight");
    paintArt(DARK_ART);
    TestBed.tick();

    expect(srcsOf(pictures())).toEqual(
      recordOf(SHAPE_IDS, (shape) =>
        clumpImage(shape, artPalette(DARK_ART, "dark")),
      ),
    );
  });

  it("draws none while the page sets no palette, having no color to draw in", () => {
    const { pictures } = TestBed.inject(ClumpPicturesService);

    expect(pictures()).toBeNull();
  });
});
