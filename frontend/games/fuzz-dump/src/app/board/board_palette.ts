import { type Signal, computed } from "@angular/core";
import type { ThemeService } from "@fz/ui/theme";
import { type TrayPalette, trayPalette } from "../../view/colors/palette";
import { BOARD_ROLES } from "./board_roles";

/**
 * Returns the board's colors from the palette on the page, as a new object
 * when the board's roles change.
 */
export function boardPalette(theme: ThemeService): Signal<TrayPalette> {
  const roles = theme.roles(BOARD_ROLES);
  return computed(() => trayPalette(roles()));
}
