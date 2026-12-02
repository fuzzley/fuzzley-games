import {
  SIM_TIMEOUT_MS,
  described,
  quantile,
  sortedTimes,
} from "@fz/core/testing";
import { svgOf } from "@fz/phaser/shapes";
import { BACKDROP_IDS } from "../../../rules/catalog/backdrops";
import { CHARGE_LEVELS } from "../../../rules/catalog/charges";
import { CUT_IDS } from "../../../rules/catalog/cuts";
import { DYE_IDS } from "../../../rules/catalog/dyes";
import { PATTERN_IDS } from "../../../rules/catalog/patterns";
import { ROOM_IDS } from "../../../rules/catalog/rooms";
import type { ThingSlot } from "../../../rules/catalog/slots";
import { THING_IDS, WARDROBE } from "../../../rules/catalog/wardrobe";
import { NEW_HOUSE } from "../../../rules/house/new_house";
import { designPalette } from "../../../testing/design_palette";
import { lookOf } from "../../../testing/looks";
import { ROOM_ART } from "../../art/room/room_art";
import { type TileSetting, type TileTap, tilePicture } from "../tile_pictures";

/** How many tiles a page holds at the most: the design's desk's 3 by 4. */
const PAGE = 12;

/** How many times a round each page is made. */
const BUILDS = 10;

/** How many rounds are timed, after one that warms the code up. */
const ROUNDS = 5;

/** The most a page of 12 may take to make, in milliseconds, at its median: §9's 8 ms. */
const MOST_MS = 8;

/** A look in every slot, its fur Frizzy and patterned, so each tile draws all it can. */
const SETTING: TileSetting = {
  look: lookOf({
    hat: "topHat",
    glasses: "goggles",
    neck: "cape",
    face: "mustache",
    seat: "cushion",
    clingers: ["daisy", "leaf", "star"],
    cut: "shaggy",
    charge: 3,
    pattern: "dipped",
  }),
  house: NEW_HOUSE,
};

/** Returns the things of a slot's shelf as their tiles. */
function thingsIn(slot: ThingSlot): readonly TileTap[] {
  return THING_IDS.filter((id) => WARDROBE[id].slot === slot).map(
    (id) => ({ kind: "thing", id }) as const,
  );
}

/** The first page of each part's shelf, as the desk shows it. */
const PAGES: Readonly<Record<string, readonly TileTap[]>> = {
  cut: CUT_IDS.map((id) => ({ kind: "cut", id }) as const),
  dye: DYE_IDS.map((id) => ({ kind: "dye", id }) as const),
  pattern: PATTERN_IDS.map((id) => ({ kind: "pattern", id }) as const),
  charge: CHARGE_LEVELS.map((id) => ({ kind: "charge", id }) as const),
  face: thingsIn("face"),
  hat: thingsIn("hat"),
  glasses: thingsIn("glasses"),
  neck: thingsIn("neck"),
  clingers: thingsIn("clingers"),
  seat: thingsIn("seat"),
  backdrop: [
    ...BACKDROP_IDS.map((id) => ({ kind: "backdrop", id }) as const),
    ...ROOM_IDS.map((id) => ({ kind: "backdrop", id: `room:${id}` }) as const),
  ],
};

/** Returns the times, in milliseconds, a page takes to be made as the shell makes it, each picture written as an image's address, each round's after one that warms the code up. */
function timesOf(page: readonly TileTap[]): readonly number[] {
  const palette = designPalette("dark");
  const shown = page.slice(0, PAGE);
  const times: number[] = [];
  for (let round = 0; round <= ROUNDS; round++) {
    for (let build = 0; build < BUILDS; build++) {
      const before = performance.now();
      for (const tile of shown) {
        const picture = tilePicture(
          tile,
          SETTING,
          palette,
          (id) => ROOM_ART[id],
        );
        if (picture !== null) encodeURIComponent(svgOf(picture));
      }
      if (round > 0) times.push(performance.now() - before);
    }
  }
  return times;
}

describe("a page of tile pictures' time", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(Object.entries(PAGES))(
    "is at most 8 ms at its median for the %s shelf's first page",
    (part, page) => {
      const times = timesOf(page);
      console.log(
        `a page of the ${part} shelf: ${described(times)} over ${String(times.length)} pages`,
      );

      expect(quantile(sortedTimes(times), 0.5)).toBeLessThanOrEqual(MOST_MS);
    },
  );
});
