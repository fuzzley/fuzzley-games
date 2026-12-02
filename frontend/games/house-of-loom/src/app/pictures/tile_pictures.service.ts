import { Injectable, inject } from "@angular/core";
import type { RoomThingId } from "../../rules/catalog/room_things";
import { placeShown } from "../../rules/game/places";
import type { ArtPalette } from "../../view/art/art_palette";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { type TileId, tileTapOf } from "../shelves/shelf_tiles";
import { HouseArtService } from "./house_art.service";

/**
 * Makes each tile's picture (C15) the first time its page shows, as an
 * image's address of the view's drawing of it in the palette in use, and
 * keeps it by its palette and what it shows: a thing and its dye, or the
 * look's fur a fur tile shows, or a room's things. A room's tile asks for
 * the house's drawings, and shows its picture once they arrive.
 */
@Injectable({ providedIn: "root" })
export class TilePicturesService {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly house = inject(HouseArtService);
  private readonly kept = new WeakMap<ArtPalette, Map<string, string>>();

  /**
   * Returns a tile's picture as an image's address, or undefined while the
   * view's parts, or a room's drawings, load. Read in a reactive context, it
   * is asked again as the palette, the look or the house changes, or the
   * drawings arrive.
   */
  readonly pictureOf = (id: TileId): string | undefined => {
    const kit = this.views.kit();
    if (kit === null) return undefined;
    const palette = this.palettes.paletteOf(kit)();
    const { look, house } = this.game.game();
    const tile = tileTapOf(id);
    const setting = { look, house };
    const kept = this.keptIn(palette);
    const key = kit.tileKey(tile, setting);
    const made = kept.get(key);
    if (made !== undefined) return made;
    const art = this.house.art();
    const image = kit.tileImageOf(
      tile,
      setting,
      palette,
      art === null ? undefined : (thing) => art.drawings[thing],
    );
    if (image === null) {
      this.house.need();
      return undefined;
    }
    kept.set(key, image);
    return image;
  };

  /**
   * Returns a room thing's tile's picture as an image's address, in the dye
   * the room shown shows it in, or undefined while the view's parts or the
   * house's drawings load, which it asks for. Read in a reactive context,
   * it is asked again as the palette or the room changes, or the drawings
   * arrive.
   */
  readonly roomPictureOf = (id: RoomThingId): string | undefined => {
    const kit = this.views.kit();
    if (kit === null) return undefined;
    const palette = this.palettes.paletteOf(kit)();
    const { place, house } = this.game.game();
    const shown = placeShown(place);
    const decor = shown.kind === "room" ? house[shown.room] : null;
    const art = this.house.art();
    if (decor === null) return undefined;
    if (art === null) {
      this.house.need();
      return undefined;
    }
    const kept = this.keptIn(palette);
    const key = kit.roomTileKey(id, decor);
    const made =
      kept.get(key) ??
      kit.roomTileImageOf(id, decor, palette, (thing) => art.drawings[thing]);
    kept.set(key, made);
    return made;
  };

  /** Returns the pictures kept in a palette, none at first. */
  private keptIn(palette: ArtPalette): Map<string, string> {
    const kept = this.kept.get(palette) ?? new Map<string, string>();
    this.kept.set(palette, kept);
    return kept;
  }
}
