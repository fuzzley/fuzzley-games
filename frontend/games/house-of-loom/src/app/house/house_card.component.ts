import {
  Component,
  type Signal,
  computed,
  effect,
  inject,
} from "@angular/core";
import { count } from "@fz/core/format";
import { recordOf } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import type { Area } from "@fz/phaser/shapes";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import { ThemeService } from "@fz/ui/theme";
import { ROOM_IDS, type RoomId } from "../../rules/catalog/rooms";
import type { Tap } from "../../rules/game/act";
import { lianaSays } from "../../rules/visits/liana_says";
import type { ArtPalette } from "../../view/art/art_palette";
import type { HousePlace } from "../../view/house/house_places";
import { DebugService } from "../debug/debug.service";
import { FeltPatchDirective } from "../panel/felt_patch.directive";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import type { ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { placeHere, placeName, placeTap } from "./house_places";

/** Describes a place's tile as the card shows it: its name, where it lies on the cutaway, its picture, the tap it plays (Close where the player is, none for the front door elsewhere), "location" where the player is there, and whether it shows the stars on the door's mat. */
interface ShownPlace {
  readonly id: HousePlace;
  readonly name: string;
  readonly style: Readonly<Record<string, string>>;
  readonly picture: string | null;
  readonly tap: Tap | null;
  readonly current: "location" | null;
  readonly mat: boolean;
}

/** Describes the card's pictures in the palette in use, made while it is open. */
interface Pictures {
  readonly cutaway: string;
  readonly liana: string;
  readonly places: Readonly<Record<HousePlace, string | null>>;
}

/** The id of Liana's line, which says what the card is about. */
const SAYS = "house-card-says";

/** A picture's whole side, as a share of itself. */
const WHOLE = { width: 1, height: 1 } as const;

/** The tap that closes the card, back where it was opened. */
const CLOSE: Tap = { kind: "close" };

/** Returns an area as a share of a box, as a style lays it out in percent. */
function shareOf(
  { x, y, width, height }: Area,
  box: { readonly width: number; readonly height: number },
): Readonly<Record<string, string>> {
  const percent = (part: number, whole: number): string =>
    `${String((part / whole) * 100)}%`;
  return {
    left: percent(x, box.width),
    top: percent(y, box.height),
    width: percent(width, box.width),
    height: percent(height, box.height),
  };
}

/** Returns the house's style: the cutaway's shape, which it keeps as it is scaled, how round a tile's picture is, how far its name reaches past it, and the cutaway's picture, where it is made. */
function houseStyle(
  { HOUSE_CARD: { box, rounding, nameReach } }: ViewKit,
  cutaway: string | null,
): Readonly<Record<string, string | null>> {
  return {
    "aspect-ratio": `${String(box.width)} / ${String(box.height)}`,
    "--cutaway-ratio": String(box.width / box.height),
    "--tile-rounding": `${String(rounding * 100)}%`,
    "--name-reach": `${String(nameReach * 100)}%`,
    "background-image": cutaway,
  };
}

/**
 * Shows the house card (decision 23), a felt patch sewn in Liana's berry
 * (C17), while the player is at it: Liana glad, beside her line, which
 * says what the card is about; then the cutaway of the house, a tile for
 * each place, the room the player is at ringed and said to be current,
 * each room's a picture of it as it is decorated, its lamps lit as it
 * keeps them, the Dressing room's the fuzzball as it is dressed (C15), and
 * the front door with the stars a game has earned on its mat; and Close.
 *
 * A room's tile goes into the room and the Dressing room's to the dressing
 * room; Close, Esc, a click beside the card and the tile of the place the
 * player is at go back where it was opened. The front door opens no card
 * yet, so its tile is a picture alone, but where a visit is in play.
 * The pictures are made while the card is open, each again only as what
 * it shows changes, a room's once the house's drawings have arrived, which
 * the card asks for as it opens.
 */
@Component({
  selector: "app-house-card",
  imports: [DialogComponent, FeltPatchDirective, IconComponent],
  templateUrl: "./house_card.component.html",
  styleUrl: "./house_card.component.scss",
})
export class HouseCardComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly theme = inject(ThemeService);
  private readonly house = inject(HouseArtService);
  private readonly debug = inject(DebugService);

  protected readonly says = SAYS;

  /** Whether the player is at the house card. */
  protected readonly open = computed(
    () => this.game.game().place.kind === "houseCard",
  );

  /** Liana's line, for how far the game has come. */
  protected readonly line = computed(() =>
    lianaSays(this.game.game().progress),
  );

  /** The stars the game has earned, which the front door's mat counts, and in words, for a screen reader. */
  protected readonly stars = computed(() => {
    const earned = Object.values(
      this.game.game().progress.stars,
    ).reduce<number>((all, each) => all + each, 0);
    return { shown: String(earned), said: count(earned, "star", "stars") };
  });

  /** Where the front door's mat lies on its picture, or nowhere while the view's parts load. */
  protected readonly mat = computed(() => {
    const kit = this.views.kit();
    return kit === null ? null : shareOf(kit.HOUSE_CARD.mat, WHOLE);
  });

  /** The palette in use, read through the view's parts, or null while they load. */
  private readonly palette = computed<ArtPalette | null>(() => {
    const kit = this.views.kit();
    return kit === null ? null : this.palettes.paletteOf(kit)();
  });

  /** Each room's picture, made again only as the room changes. */
  private readonly rooms = recordOf(ROOM_IDS, (room) => this.roomPicture(room));

  /** The fuzzball's picture as it is dressed. */
  private readonly dressed = computed(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (kit === null || palette === null) return null;
    const { look, house } = this.game.game();
    const art = this.house.art();
    return kit.HOUSE_CARD.dressed(
      look,
      house,
      palette,
      this.debug.feelOr(kit.FEEL),
      art === null ? undefined : (id) => art.drawings[id],
    );
  });

  /** The card's pictures, made while it is open, or null while it is closed or the view's parts load. */
  private readonly pictures = computed<Pictures | null>(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (!this.open() || kit === null || palette === null) return null;
    return {
      cutaway: `url("${kit.HOUSE_CARD.cutaway(palette)}")`,
      liana: kit.HOUSE_CARD.liana(this.theme.mode()),
      places: {
        ...recordOf(ROOM_IDS, (room) => this.rooms[room]()),
        dressingRoom: this.dressed(),
        frontDoor: kit.HOUSE_CARD.door(palette),
      },
    };
  });

  /** The colors the card is sewn in, Liana's berry's, as the custom properties the felt reads, or none while the view's parts load. */
  protected readonly thread = computed(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (kit === null || palette === null) return null;
    const { stitch, felt, tint } = kit.HOUSE_CARD.thread(palette);
    return {
      "--thread": cssHex(stitch),
      "--thread-felt": cssHex(felt),
      "--thread-tint": cssHex(tint),
    };
  });

  /** What the card shows: the house, as the cutaway's shape and its picture, made while it is open, Liana's picture, and each place's tile, none while the view's parts load. */
  protected readonly card = computed(() => {
    const kit = this.views.kit();
    const pictures = this.pictures();
    const here = placeHere(this.game.game());
    return {
      house: kit === null ? null : houseStyle(kit, pictures?.cutaway ?? null),
      liana: pictures?.liana ?? null,
      places:
        kit === null ? [] : this.placesOf(kit, here, pictures?.places ?? null),
    };
  });

  constructor() {
    effect(() => {
      if (this.open()) this.house.need();
    });
  }

  /** Plays a place's tap, where its tile plays one. */
  protected go(tap: Tap): void {
    this.game.play(tap);
  }

  /** Closes the card, back where it was opened. */
  protected close(): void {
    this.game.play({ kind: "close" });
  }

  /** Returns each place's tile as the card shows it. */
  private placesOf(
    kit: ViewKit,
    here: HousePlace,
    pictures: Pictures["places"] | null,
  ): readonly ShownPlace[] {
    const { box, places, tiles } = kit.HOUSE_CARD;
    return places.map((id) => ({
      id,
      name: placeName(id),
      style: shareOf(tiles[id].tile, box),
      picture: pictures?.[id] ?? null,
      tap: id === here ? CLOSE : placeTap(id),
      current: id === here ? "location" : null,
      mat: id === "frontDoor",
    }));
  }

  /** Returns a room's picture, made again only as the room, the palette or the house's drawings change, or null until they have arrived. */
  private roomPicture(room: RoomId): Signal<string | null> {
    const decor = computed(() => this.game.game().house[room]);
    return computed(() => {
      const kit = this.views.kit();
      const palette = this.palette();
      const art = this.house.art();
      if (kit === null || palette === null || art === null) return null;
      return kit.HOUSE_CARD.room(decor(), palette, (id) => art.drawings[id]);
    });
  }
}
