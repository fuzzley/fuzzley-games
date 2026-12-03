// The shelves laid out for a spec that renders the whole page, as a phone
// lays them, since jsdom gives every element no room, and the shelves,
// measuring theirs as the page first renders, would show a single tile.

import { resize } from "@fz/phaser/testing";

/** The shelves' box on the design's phone, in CSS px: 4 tiles across, and a row of them, the page the shelves begin with before they are measured. */
export const PHONE_SHELVES = { width: 366, height: 160 } as const;

/** Lays the page's shelves out as the design's phone does, a row of 4 tiles. */
export function layShelvesOut(): void {
  const shelves = document.querySelector("app-shelves");
  if (shelves === null) throw new Error("No shelves on the page.");
  resize(shelves, PHONE_SHELVES.width, PHONE_SHELVES.height);
}
