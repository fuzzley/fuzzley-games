// The tiles of each part's shelf, as the design's shelfOf() lists them: the
// 12 cuts, the 12 dyes, the 6 patterns and the 4 charges of the fur; each
// worn slot's things after Nothing; the clingers; and the 9 backdrops, then
// the 6 rooms of the house. A tile is worn where the look has it on, and
// locked where the player doesn't own it yet: a dye, a charge and a room
// never are. And the tap each tile plays.

import type { NothingTile, ShelfTile, StyleMark } from "@fz/dress-up/app/shelf";
import {
  BACKDROPS,
  BACKDROP_IDS,
  type BackdropId,
} from "../../rules/catalog/backdrops";
import {
  CHARGES,
  CHARGE_LEVELS,
  CHARGE_WORDS,
  type Charge,
} from "../../rules/catalog/charges";
import { CUTS, CUT_IDS, type CutId } from "../../rules/catalog/cuts";
import { DYE_IDS, DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import {
  PATTERNS,
  PATTERN_IDS,
  type PatternId,
} from "../../rules/catalog/patterns";
import { ROOMS, ROOM_IDS, type RoomId } from "../../rules/catalog/rooms";
import type { ThingSlot } from "../../rules/catalog/slots";
import { STYLE_NAMES, type StyleId } from "../../rules/catalog/styles";
import {
  THING_IDS,
  type ThingId,
  WARDROBE,
  type WardrobeId,
} from "../../rules/catalog/wardrobe";
import type { Tap } from "../../rules/game/act";
import type { Part } from "../../rules/game/game";
import type { Look } from "../../rules/look/look";
import type { TileTap } from "../../view/tiles/tile_pictures";

/** A tile of the dressing room's shelves: a thing worn, by its id, or a cut, a dye, a pattern, a charge, a backdrop or a room, by its kind and id. */
export type TileId =
  | ThingId
  | `cut:${CutId}`
  | `dye:${DyeId}`
  | `pattern:${PatternId}`
  | `charge:${Charge}`
  | `backdrop:${BackdropId}`
  | `room:${RoomId}`;

/** Describes what a shelf's tiles are worked out from: the look, the wardrobe's tiles the player owns, and whether a tile shows its styles' marks, as it does while a visit is in play. */
export interface ShelfOf {
  readonly look: Look;
  readonly owned: ReadonlySet<WardrobeId>;
  readonly marked: boolean;
}

/** The most marks a tile shows, as the design's tile shows a thing's first 2 styles. */
const MOST_MARKS = 2;

/** Returns the marks of a thing's styles, its first 2, or none where the shelf shows none. */
function marksOf(
  styles: readonly StyleId[],
  marked: boolean,
): readonly StyleMark[] {
  if (!marked) return [];
  return styles.slice(0, MOST_MARKS).map((style) => ({
    icon: `style-${style}`,
    word: STYLE_NAMES[style],
  }));
}

/** Returns a tile that is never locked and shows no marks, worn where the look has it on. */
function openTile(id: TileId, name: string, worn: boolean): ShelfTile<TileId> {
  return { kind: "thing", id, name, worn, locked: false, marks: [] };
}

/** Returns the things worn in a slot, in the order its shelf shows them. */
function thingsIn(slot: ThingSlot): readonly ThingId[] {
  return THING_IDS.filter((id) => WARDROBE[id].slot === slot);
}

/**
 * Returns the tiles of a part's shelf, in the order they stand: a worn
 * slot's led by Nothing, worn while it holds nothing.
 */
export function tilesOf(
  part: Part,
  { look, owned, marked }: ShelfOf,
): readonly ShelfTile<TileId>[] {
  switch (part) {
    case "cut":
      return CUT_IDS.map((id) => ({
        ...openTile(`cut:${id}`, CUTS[id].name, look.cut === id),
        locked: !owned.has(`cut:${id}`),
      }));
    case "dye":
      return DYE_IDS.map((id) =>
        openTile(`dye:${id}`, DYE_NAMES[id], look.dye === id),
      );
    case "pattern":
      return PATTERN_IDS.map((id) => ({
        ...openTile(`pattern:${id}`, PATTERNS[id].name, look.pattern === id),
        locked: !owned.has(`pattern:${id}`),
      }));
    case "charge":
      return CHARGE_LEVELS.map((level) =>
        openTile(
          `charge:${level}`,
          CHARGE_WORDS[CHARGES[level]].name,
          look.charge === level,
        ),
      );
    case "backdrop":
      return [
        ...BACKDROP_IDS.map((id) => ({
          kind: "thing" as const,
          id: `backdrop:${id}` as const,
          name: BACKDROPS[id].name,
          worn: look.backdrop === id,
          locked: !owned.has(`backdrop:${id}`),
          marks: marksOf(BACKDROPS[id].styles, marked),
        })),
        ...ROOM_IDS.map((id) =>
          openTile(
            `room:${id}`,
            ROOMS[id].name,
            look.backdrop === `room:${id}`,
          ),
        ),
      ];
    case "clingers":
      return thingsIn("clingers").map((id) =>
        thingTile(
          id,
          owned,
          marked,
          look.clingers.some((clung) => clung.id === id),
        ),
      );
    case "face":
    case "hat":
    case "glasses":
    case "neck":
    case "seat": {
      const worn = look[part];
      const nothing: NothingTile = {
        kind: "nothing",
        worn: worn === undefined,
      };
      return [
        nothing,
        ...thingsIn(part).map((id) =>
          thingTile(id, owned, marked, worn?.id === id),
        ),
      ];
    }
  }
}

/** Returns a thing's tile, locked where the player doesn't own it, its styles' marks shown where the shelf shows them. */
function thingTile(
  id: ThingId,
  owned: ReadonlySet<WardrobeId>,
  marked: boolean,
  worn: boolean,
): ShelfTile<TileId> {
  const thing = WARDROBE[id];
  return {
    kind: "thing",
    id,
    name: thing.name,
    worn,
    locked: !owned.has(id),
    marks: marksOf(thing.styles, marked),
  };
}

/** Each tile's tap, by its id. */
const TAPS: ReadonlyMap<TileId, TileTap> = new Map<TileId, TileTap>([
  ...THING_IDS.map((id): [TileId, TileTap] => [id, { kind: "thing", id }]),
  ...CUT_IDS.map((id): [TileId, TileTap] => [`cut:${id}`, { kind: "cut", id }]),
  ...DYE_IDS.map((id): [TileId, TileTap] => [`dye:${id}`, { kind: "dye", id }]),
  ...PATTERN_IDS.map((id): [TileId, TileTap] => [
    `pattern:${id}`,
    { kind: "pattern", id },
  ]),
  ...CHARGE_LEVELS.map((id): [TileId, TileTap] => [
    `charge:${id}`,
    { kind: "charge", id },
  ]),
  ...BACKDROP_IDS.map((id): [TileId, TileTap] => [
    `backdrop:${id}`,
    { kind: "backdrop", id },
  ]),
  ...ROOM_IDS.map((id): [TileId, TileTap] => [
    `room:${id}`,
    { kind: "backdrop", id: `room:${id}` },
  ]),
]);

/** Returns the tap a tile plays, which says what its picture shows. */
export function tileTapOf(id: TileId): TileTap {
  const tap = TAPS.get(id);
  if (tap === undefined) throw new RangeError(`No tile is ${id}.`);
  return tap;
}

/** Returns the tap a tile plays, or Nothing's, for null. */
export function tapOf(id: TileId | null): Tap {
  return id === null ? { kind: "nothing" } : tileTapOf(id);
}
