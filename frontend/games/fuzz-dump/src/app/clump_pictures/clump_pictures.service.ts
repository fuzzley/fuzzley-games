import { Injectable, type Signal, computed, inject } from "@angular/core";
import { recordOf } from "@fz/core/records";
import { ThemeService } from "@fz/ui/theme";
import { SHAPES, SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import { clumpImage } from "../../view/art/pictures";
import {
  ART_ROLES,
  type ArtPalette,
  type ArtRoles,
  artPalette,
} from "../../view/colors/art_palette";

/**
 * Describes a clump's picture as the shell shows it: the image's address,
 * and the squares its shape fills across and down, which size it.
 */
export interface ClumpPicture {
  readonly src: string;
  readonly across: number;
  readonly down: number;
}

/** Each shape's picture, by its id. */
export type ClumpPictures = Readonly<Record<ShapeId, ClumpPicture>>;

/**
 * Draws each clump's picture for Pocket and Waiting (C11), from the art the
 * scene bakes, in the palette on the page.
 */
@Injectable({ providedIn: "root" })
export class ClumpPicturesService {
  private readonly palette: Signal<ArtPalette | null> = inject(
    ThemeService,
  ).palette(ART_ROLES, (roles, mode) =>
    isPainted(roles) ? artPalette(roles, mode) : null,
  );

  /**
   * Each shape's picture, drawn anew as the palette changes, or null while
   * the page sets none of the art's roles, as before its stylesheet applies,
   * when there is no color to draw them in.
   */
  readonly pictures = computed<ClumpPictures | null>(() => {
    const palette = this.palette();
    if (palette === null) return null;
    return recordOf(SHAPE_IDS, (shape) => ({
      src: clumpImage(shape, palette),
      ...spanOf(shape),
    }));
  });
}

/** Returns whether the page sets every role the art is drawn in. */
function isPainted(roles: ArtRoles): boolean {
  return Object.values(roles).every((color) => color !== "");
}

/** Returns the squares a shape fills across and down, before any turn. */
function spanOf(shape: ShapeId): Pick<ClumpPicture, "across" | "down"> {
  const { cells } = SHAPES[shape];
  const xs = cells.map(({ x }) => x);
  const ys = cells.map(({ y }) => y);
  return {
    across: Math.max(...xs) - Math.min(...xs) + 1,
    down: Math.max(...ys) - Math.min(...ys) + 1,
  };
}
