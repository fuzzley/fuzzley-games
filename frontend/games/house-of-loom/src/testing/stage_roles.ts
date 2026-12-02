// The palette's roles a spec paints the page in, so the stage's colors can
// be read from it in jsdom, which applies no palette's stylesheet.

import type { StageRoles } from "../view/colors/palette";

/** The roles the stage is drawn in, as a dark palette paints them. */
export const MIDNIGHT_ROLES: StageRoles = {
  page: "#0f1729",
  panel: "#16253f",
  panelRaised: "#1e3050",
  line: "#2b3f63",
  text: "#e9eef8",
  muted: "#9aa9c4",
  accent: "#4cc3ff",
  onAccent: "#08121f",
  warning: "#ffb347",
};
