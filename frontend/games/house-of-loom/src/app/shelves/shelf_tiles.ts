// The tiles of each part's shelf, as the design's shelfOf() lists them: the
// 12 cuts, the 12 dyes, the 6 patterns and the 4 charges of the fur; each
// worn slot's things after Nothing; the clingers; and the 9 backdrops, then
// the 6 rooms of the house. A tile is worn where the look has it on, and
// locked where the rules lock its tap. And the tap each tile plays.

import type { IconName } from "@fz/ui/icon";
import { BACKDROPS, BACKDROP_IDS } from "../../rules/catalog/backdrops";
import {
  CHARGE_LEVELS,
  type Charge,
  chargeWordsOf,
} from "../../rules/catalog/charges";
import { CUTS, CUT_IDS } from "../../rules/catalog/cuts";
import { DYE_IDS, DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import { PATTERNS, PATTERN_IDS } from "../../rules/catalog/patterns";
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
import { isLocked } from "../../rules/game/act_dressing";
import type { Part } from "../../rules/game/game";
import type { Look } from "../../rules/look/look";
import type { TileTap } from "../../view/tiles/tile_pictures";

/** Describes a style's mark, which a tile shows beside its word, such as `style-sunny` beside "Sunny". */
export interface StyleMark {
  readonly icon: IconName;
  readonly word: string;
}

/** Describes a thing's tile on the open part's shelf. */
export interface ThingTile<T extends string> {
  readonly kind: "thing";
  readonly id: T;
  /** The word a player reads on it, which names it. */
  readonly name: string;
  /** Whether the open part holds it. */
  readonly worn: boolean;
  /** Whether it is a gift to come: not yet the player's to wear. */
  readonly locked: boolean;
  /** The marks of its styles, each shown beside its word: none where the game shows none. */
  readonly marks: readonly StyleMark[];
}

/** Describes the tile that empties the open part, worn while it holds nothing, which the game offers where the part may be bare. */
export interface NothingTile {
  readonly kind: "nothing";
  readonly worn: boolean;
}

/** Describes a tile of the open part: a thing's, or Nothing. */
export type ShelfTile<T extends string> = ThingTile<T> | NothingTile;

/** A tile of the dressing room's shelves: a tile of the wardrobe, which may be locked, or a dye, a charge or a room, by its kind and id. */
export type TileId =
  WardrobeId | `dye:${DyeId}` | `charge:${Charge}` | `room:${RoomId}`;

/** Describes what a shelf's tiles are worked out from: the look, the wardrobe's tiles the player owns, and whether a tile shows its styles' marks, as it does while a visit is in play. */
export interface ShelfOf {
  readonly look: Look;
  readonly owned: ReadonlySet<WardrobeId>;
  readonly marked: boolean;
}

/** The most marks a tile shows, as the design's tile shows a thing's first 2 styles. */
const MOST_MARKS = 2;

/** Returns a style's mark, as a tile shows it beside its word. */
export function styleMarkOf(style: StyleId): StyleMark {
  return { icon: `style-${style}`, word: STYLE_NAMES[style] };
}

/** Returns the marks of a thing's styles, its first 2, or none where the shelf shows none. */
export function marksOf(
  styles: readonly StyleId[],
  marked: boolean,
): readonly StyleMark[] {
  if (!marked) return [];
  return styles.slice(0, MOST_MARKS).map(styleMarkOf);
}

/** Returns a tile, worn where the look has it on, locked where the rules lock its tap, with the marks it shows. */
function tileOf(
  id: TileId,
  name: string,
  worn: boolean,
  owned: ReadonlySet<WardrobeId>,
  marks: readonly StyleMark[] = [],
): ShelfTile<TileId> {
  const locked = isLocked(tileTapOf(id), owned);
  return { kind: "thing", id, name, worn, locked, marks };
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
      return CUT_IDS.map((id) =>
        tileOf(`cut:${id}`, CUTS[id].name, look.cut === id, owned),
      );
    case "dye":
      return DYE_IDS.map((id) =>
        tileOf(`dye:${id}`, DYE_NAMES[id], look.dye === id, owned),
      );
    case "pattern":
      return PATTERN_IDS.map((id) =>
        tileOf(`pattern:${id}`, PATTERNS[id].name, look.pattern === id, owned),
      );
    case "charge":
      return CHARGE_LEVELS.map((level) =>
        tileOf(
          `charge:${level}`,
          chargeWordsOf(level).name,
          look.charge === level,
          owned,
        ),
      );
    case "backdrop":
      return [
        ...BACKDROP_IDS.map((id) =>
          tileOf(
            `backdrop:${id}`,
            BACKDROPS[id].name,
            look.backdrop === id,
            owned,
            marksOf(BACKDROPS[id].styles, marked),
          ),
        ),
        ...ROOM_IDS.map((id) =>
          tileOf(
            `room:${id}`,
            ROOMS[id].name,
            look.backdrop === `room:${id}`,
            owned,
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

/** Returns a thing's tile, its styles' marks shown where the shelf shows them. */
function thingTile(
  id: ThingId,
  owned: ReadonlySet<WardrobeId>,
  marked: boolean,
  worn: boolean,
): ShelfTile<TileId> {
  const { name, styles } = WARDROBE[id];
  return tileOf(id, name, worn, owned, marksOf(styles, marked));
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
