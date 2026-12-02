// What each tile of the dressing room's shelves shows (C15), as the
// design's drawTile() draws it: a thing worn, in the dye it would go on in,
// on its plate; a fuzzball for each cut, dye, pattern and static level, in
// the look's fur; and a backdrop's scene, or a room of the house, as the
// stage shows it, cut to the tile. Each is a picture in its drawing's own
// units, which the shell writes as an SVG image once and keeps by its key.

import type { Painting } from "@fz/phaser/shapes";
import { isBackdropId } from "../../rules/catalog/backdrops";
import type { DyeId } from "../../rules/catalog/dyes";
import { type ThingId, WARDROBE } from "../../rules/catalog/wardrobe";
import type { Tap } from "../../rules/game/act";
import type { House } from "../../rules/house/decor";
import { secondOf } from "../../rules/look/fur";
import { type Look, roomOf } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";
import { BACKDROP_ART } from "../art/backdrops";
import { type Coat, body } from "../art/doll";
import { type ThingDrawing, type View, pictureOf } from "../art/drawing";
import { eyes } from "../art/eyes";
import { type Art, group, roundBoxPath } from "../art/kit";
import { platedPicture } from "../art/plates";
import { THING_ART } from "../art/things";
import { type RoomArtOf, roomDrawing } from "../stage/stage_drawing";

/** A tile of the dressing room's shelves, as the tap it plays: a thing worn, a cut, a dye, a pattern, a charge, or a backdrop or a room to stand in. */
export type TileTap = Extract<
  Tap,
  { readonly kind: "thing" | "cut" | "dye" | "pattern" | "charge" | "backdrop" }
>;

/** Describes what a tile's picture is drawn from beside the palette: the look, whose fur the fur's tiles show, and the house, whose rooms the backdrop's shelf shows. */
export interface TileSetting {
  readonly look: Look;
  readonly house: House;
}

/**
 * The view a fuzzball's tile shows it in, about its middle: wide enough
 * for the cut that reaches furthest at Soft, Fringe, whose fur hangs 161
 * units below the middle, and its edge. The design's tile draws it larger,
 * at 139, and lets a cut's tufts run past the picture, which an image cuts
 * off.
 */
export const FUR_VIEW: View = [0, 0, 172];

/** The view a dye's tile shows its smooth fuzzball in, nearer than {@link FUR_VIEW}, as the design's tile draws it, since a smooth cut reaches only 100 units from the middle. */
export const DYE_VIEW: View = [0, 0, 150 / 1.08];

/** The view the static's tiles show the fuzzball in, wider than {@link FUR_VIEW}, for Frizzy Fringe's fur, 185 units from the middle. */
export const CHARGE_VIEW: View = [0, 0, 192];

/** How much of a thing's tile a clinger fills, against a thing worn, as the design draws it. */
export const CLINGER_SHARE = 0.72;

/**
 * How a backdrop's scene or a room, 400 units a side about its middle, is
 * cut to its tile, as the design cuts it: its whole width, from 136.7
 * units above its middle to 203.3 below, the corners rounded.
 */
export const SCENE_CUT = { top: -136.7, height: 340, corner: 53 } as const;

/** Returns the dye a thing's tile shows it in: the one it was given where the look has it on, the last stuck for a clinger, or else its own. */
function dyeOnTile(id: ThingId, look: Look): DyeId {
  const thing = WARDROBE[id];
  const on =
    thing.slot === "clingers"
      ? look.clingers.filter((clung) => clung.id === id).at(-1)
      : look[thing.slot];
  return on?.id === id ? (on.dye ?? thing.dye) : thing.dye;
}

/**
 * Returns what a tile's picture holds beside the palette, as a key it is
 * kept by: a thing's dye, the look's fur a fur tile shows, or a room's
 * things.
 */
export function tileKey(tile: TileTap, { look, house }: TileSetting): string {
  const named = `${tile.kind}:${String(tile.id)}`;
  switch (tile.kind) {
    case "thing":
      return `${named} ${dyeOnTile(tile.id, look)}`;
    case "cut":
      return `${named} ${look.dye}`;
    case "dye":
      return named;
    case "pattern":
      return `${named} ${look.cut} ${look.dye} ${secondOf(look)}`;
    case "charge":
      return `${named} ${look.cut} ${look.dye}`;
    case "backdrop":
      return isBackdropId(tile.id)
        ? named
        : `${named} ${JSON.stringify(house[roomOf(tile.id)])}`;
  }
}

/** Returns a fuzzball in a coat, its eyes at rest, as a fur tile's picture shows it. */
function fuzzballPicture(
  coat: Coat,
  palette: ArtPalette,
  view: View = FUR_VIEW,
): Painting {
  return pictureOf(view, [...body(coat), ...eyes("rest", palette)]);
}

/** Returns a scene 400 units a side about its middle cut to its tile, as {@link SCENE_CUT} has it. */
function scenePicture(scene: Art): Painting {
  const { top, height, corner } = SCENE_CUT;
  return {
    width: 400,
    height,
    commands: group(`translate(200 ${String(-top)})`, scene, {
      clip: { d: roundBoxPath(-200, top, 400, height, corner) },
    }),
  };
}

/** Returns a thing's picture in the dye its tile shows it in, on its plate, a clinger smaller than a thing worn. */
function thingPicture(id: ThingId, look: Look, palette: ArtPalette): Painting {
  const drawing: ThingDrawing = THING_ART[id];
  const [x, y, half] = drawing.view;
  const reach = WARDROBE[id].slot === "clingers" ? half / CLINGER_SHARE : half;
  return platedPicture(
    {
      view: [x, y, reach],
      draw: (dye, inPalette) => [
        ...(drawing.behind?.(dye, inPalette) ?? []),
        ...drawing.draw(dye, inPalette),
      ],
    },
    palette.dyes[dyeOnTile(id, look)],
    palette,
  );
}

/**
 * Returns a tile's picture in a palette, or null for a room's while the
 * house's drawings haven't been handed in.
 */
export function tilePicture(
  tile: TileTap,
  { look, house }: TileSetting,
  palette: ArtPalette,
  roomArt: RoomArtOf | undefined,
): Painting | null {
  const fur = palette.dyes[look.dye];
  switch (tile.kind) {
    case "thing":
      return thingPicture(tile.id, look, palette);
    case "cut":
      return fuzzballPicture({ cut: tile.id, charge: 1, dye: fur }, palette);
    case "dye":
      return fuzzballPicture(
        { cut: "smooth", charge: 1, dye: palette.dyes[tile.id] },
        palette,
        DYE_VIEW,
      );
    case "pattern":
      return fuzzballPicture(
        {
          cut: look.cut,
          charge: 1,
          dye: fur,
          pattern: tile.id,
          second: palette.dyes[secondOf(look)],
        },
        palette,
      );
    case "charge":
      return fuzzballPicture(
        { cut: look.cut, charge: tile.id, dye: fur },
        palette,
        CHARGE_VIEW,
      );
    case "backdrop":
      if (isBackdropId(tile.id)) {
        return scenePicture(
          BACKDROP_ART[`backdrop:${tile.id}`].draw(fur, palette),
        );
      }
      return roomArt === undefined
        ? null
        : scenePicture(roomDrawing(house[roomOf(tile.id)], palette, roomArt));
  }
}
