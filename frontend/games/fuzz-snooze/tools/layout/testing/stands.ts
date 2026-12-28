// How a page stands, and the most it shows, as the layout check's specs hold a
// page to them.

import type { Most, Stand } from "../inspect_page.mjs";

/** A page as a pass brings it to stand: sliding by Drag, under no card and no dialog, the line saying nothing. */
export const STAND: Stand = {
  way: "drag",
  card: null,
  line: null,
  dialog: null,
};

/** The most a page shows whose readouts show no figure, and whose line never says anything. */
export const NOTHING: Most = { figures: [], lines: [] };
