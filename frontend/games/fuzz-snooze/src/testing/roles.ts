import path from "node:path";
import { stylesheetPalettes } from "@fz/style/testing";
import { ART_ROLES, type ArtRoles } from "../view/colors/art_palette";

/** The game's palettes, as its global stylesheet sets them. */
export const PALETTES = stylesheetPalettes(
  // Built from `import.meta.dirname`, since jsdom's `URL` isn't Node's.
  path.join(import.meta.dirname, "../app/styles/global.scss"),
);

/** The colors the page gives the board in a light palette. */
export const LIGHT_ROLES: ArtRoles = PALETTES.rolesIn("classic", ART_ROLES);

/** The colors the page gives the board in a dark palette. */
export const DARK_ROLES: ArtRoles = PALETTES.rolesIn("midnight", ART_ROLES);
