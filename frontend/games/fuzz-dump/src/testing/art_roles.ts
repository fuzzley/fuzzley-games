import { paintRoles } from "@fz/style/testing";
import { ART_ROLES, type ArtRoles } from "../view/colors/art_palette";

/** The art's roles in a light palette's colors, as a page's stylesheet might set them. */
export const LIGHT_ART: ArtRoles = {
  field: "#f4efe6",
  text: "#1d2433",
  line: "#d6cdbd",
  muted: "#5b6578",
  accent: "#2563eb",
  warning: "#8a5a00",
};

/** The art's roles in a dark palette's colors. */
export const DARK_ART: ArtRoles = {
  field: "#16213a",
  text: "#eef2fa",
  line: "#2b3a5c",
  muted: "#93a1bd",
  accent: "#4cc2ff",
  warning: "#f5c84c",
};

/**
 * Gives the page the art's roles in a palette's colors until the test
 * finishes, as its stylesheet would, so the shell can draw the clumps'
 * pictures, which jsdom's page, with no stylesheet, has no color for.
 */
export function paintArt(roles: ArtRoles = LIGHT_ART): void {
  paintRoles(ART_ROLES, roles);
}
