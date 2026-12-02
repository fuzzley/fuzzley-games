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
 * How many pictures a tile keeps, its newest: one for each dye, look or
 * room it showed, as a room's tile on the backdrop's shelf shows the room
 * as it is decorated, which changes with every tap there.
 */
const MOST_KEPT = 4;

/**
 * Makes each tile's picture (C15) the first time its page shows, as an
 * image's address of the view's drawing of it in the palette in use, and
 * keeps it by its palette and what it shows: a thing and its dye, or the
 * look's fur a fur tile shows, or a room's things, the newest few a tile.
 * A room's tile asks for the house's drawings, and shows its picture once
 * they arrive.
 */
@Injectable({ providedIn: "root" })
export class TilePicturesService {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly house = inject(HouseArtService);
  /** The pictures kept in each palette, by tile, then by what it shows, newest last. */
  private readonly kept = new WeakMap<
    ArtPalette,
    Map<TileId | RoomThingId, Map<string, string>>
  >();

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
    const image = this.keptOrMade(
      palette,
      id,
      kit.tileKey(tile, setting),
      () => {
        const art = this.house.art();
        return kit.tileImageOf(
          tile,
          setting,
          palette,
          art === null ? undefined : (thing) => art.drawings[thing],
        );
      },
    );
    if (image === null) {
      this.house.need();
      return undefined;
    }
    return image;
  };

  /**
   * Returns a room thing's tile's picture as an image's address, in the dye
   * the room shown shows it in, or undefined while the view's parts or the
   * house's drawings load, which it asks for.
   *
   * Read in a reactive context, it is asked again as the palette or the
   * room changes, or the drawings arrive.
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
    return this.keptOrMade(palette, id, kit.roomTileKey(id, decor), () =>
      kit.roomTileImageOf(id, decor, palette, (thing) => art.drawings[thing]),
    );
  };

  /**
   * Returns a tile's picture of what it shows, as a key says it, kept in a
   * palette, or else made, kept as the tile's newest, and the tile's oldest
   * let go past {@link MOST_KEPT}; or null where none can be made yet, as
   * `make` may say.
   */
  private keptOrMade<Made extends string | null>(
    palette: ArtPalette,
    id: TileId | RoomThingId,
    key: string,
    make: () => Made,
  ): string | Made {
    const tiles =
      this.kept.get(palette) ??
      new Map<TileId | RoomThingId, Map<string, string>>();
    this.kept.set(palette, tiles);
    const kept = tiles.get(id) ?? new Map<string, string>();
    tiles.set(id, kept);
    const image = kept.get(key) ?? make();
    if (image === null) return image;
    kept.delete(key);
    kept.set(key, image);
    for (const oldest of kept.keys()) {
      if (kept.size <= MOST_KEPT) break;
      kept.delete(oldest);
    }
    return image;
  }
}
