// The inks a room's things are drawn in, as the design's room.mjs dyes
// them in its roomSvg(): each thing in the dye it was given or else the one
// it comes in, and the walls and the floor a tone deeper in a light palette
// where a pale thing before them, or the pale fur of a fuzzball standing in
// the room, would not stand out from them, as its behind() deepens them;
// and the color of what flies from a thing as it answers a tap, as the
// sketch's flying() draws it.

import type { DyeId } from "../../rules/catalog/dyes";
import type {
  AnswerEffect,
  RoomThingId,
} from "../../rules/catalog/room_things";
import type { SpotId } from "../../rules/catalog/spots";
import type { Decor, Placed } from "../../rules/house/decor";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { type Surface, surfaceBehind } from "../colors/deepen";

/** Describes the dye each room thing comes in, by its id, as the catalog's `ROOM_THINGS` gives it. */
export type RoomDyes = Readonly<Record<RoomThingId, { readonly dye: DyeId }>>;

/** Describes a room as its things are inked: its decor, the palette, the dye each thing comes in, and the fur's color of a fuzzball standing in it, where one does. */
export interface RoomInking {
  readonly decor: Decor;
  readonly palette: ArtPalette;
  readonly dyes: RoomDyes;
  readonly fur: number | undefined;
}

/** The spots whose things stand before a room's walls, and before its floor, so the surface behind a pale one deepens, as the design's room.mjs has them. */
const BEFORE = {
  walls: ["window", "hanging", "above", "big", "corner"],
  floor: ["rug", "big", "corner"],
} as const satisfies Readonly<Record<Surface, readonly SpotId[]>>;

/** Returns the dye a thing in a spot shows: the one it was given, or else the one it comes in. */
function dyeIn(placed: Placed, dyes: RoomDyes): DyeId {
  return placed.dye ?? dyes[placed.id].dye;
}

/**
 * Returns the inks a thing in a spot of a room is drawn in: its dye's, or,
 * for the walls and the floor, those a tone deeper in a light palette where
 * a pale thing before them, or the pale fur of a fuzzball standing in the
 * room, would not stand out from them.
 */
export function inksOf(
  placed: Placed,
  spot: SpotId,
  room: RoomInking,
): DyeInks {
  const { decor, palette, dyes, fur } = room;
  const inks = palette.dyes[dyeIn(placed, dyes)];
  if (spot !== "walls" && spot !== "floor") return inks;
  return surfaceBehind(inks, spot, palette, [
    ...BEFORE[spot].flatMap((before) => {
      const thing = decor[before];
      return thing === undefined ? [] : [palette.dyes[dyeIn(thing, dyes)].main];
    }),
    ...(fur === undefined ? [] : [fur]),
  ]);
}

/** Returns the color what flies from a room thing as it answers a tap is drawn in: stars in the palette's warning, drops in Blue's tint and steam in Cotton's main color. */
export function answerInk(effect: AnswerEffect, palette: ArtPalette): number {
  switch (effect) {
    case "stars":
      return palette.warning;
    case "drops":
      return palette.dyes.blue.light;
    case "steam":
      return palette.dyes.cotton.main;
  }
}
