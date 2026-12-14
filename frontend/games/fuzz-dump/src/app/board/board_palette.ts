import type { Signal } from "@angular/core";
import type { ThemeService } from "@fz/ui/theme";
import {
  ART_ROLES,
  type ArtPalette,
  artPalette,
} from "../../view/colors/art_palette";

/**
 * Returns the colors the board's art is drawn in, from the palette on the
 * page and its mode, as a new object when the art's roles or the mode
 * change.
 */
export function boardPalette(theme: ThemeService): Signal<ArtPalette> {
  return theme.palette(ART_ROLES, artPalette);
}
