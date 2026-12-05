import {
  Component,
  type Signal,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { count } from "@fz/core/format";
import { recordOf } from "@fz/core/records";
import { GAME_RANDOM } from "@fz/game-ui/random";
import type { Area } from "@fz/phaser/shapes";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import { ThemeService } from "@fz/ui/theme";
import { ROOM_IDS, type RoomId } from "../../rules/catalog/rooms";
import type { Tap } from "../../rules/game/act";
import { lianaSays } from "../../rules/visits/liana_says";
import { starsEarned } from "../../rules/visits/progress";
import type { ArtPalette } from "../../view/art/art_palette";
import type { HousePlace } from "../../view/house/house_places";
import { placeName } from "../../view/words/place_names";
import { DebugService } from "../debug/debug.service";
import { FeltPatchDirective } from "../panel/felt_patch.directive";
import { threadStyle } from "../panel/thread_style";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { StagePaletteService } from "../play/stage_palette.service";
import type { CardLiana, ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { placeHere, placeTap } from "./house_places";
import { type LianaFrame, moveLiana } from "./liana_moves";

/** Describes the front door's bell as the card rings it, each part a picture of the tile whole: its hook and body, and its clapper. */
interface Bell {
  readonly body: string;
  readonly clapper: string;
}

/**
 * Describes a place's tile as the card shows it: its name, where it lies
 * on the cutaway, its picture, the tap it plays (Close where the player
 * is, but at the front door, which opens it always), "location" where the
 * player is there, and, on the front door's, that it is ringed, its bell,
 * and where the stars lie on the door's mat.
 */
interface ShownPlace {
  readonly id: HousePlace;
  readonly name: string;
  readonly style: Readonly<Record<string, string>>;
  readonly picture: string | null;
  readonly tap: Tap;
  readonly current: "location" | null;
  readonly ringed: boolean;
  readonly bell: Bell | null;
  readonly mat: Readonly<Record<string, string>> | null;
}

/** Describes the card's pictures in the palette in use, made while it is open: the cutaway, each place's, the front door's without its bell, and the bell, and the Gold the door is ringed in, with its dark rim. */
interface Pictures {
  readonly cutaway: string;
  readonly places: Readonly<Record<HousePlace, string | null>>;
  readonly bell: Bell;
  readonly ring: { readonly ring: string; readonly rim: string };
}

/** The id of Liana's line, which says what the card is about. */
const SAYS = "house-card-says";

/** A picture's whole side, as a share of itself. */
const WHOLE = { width: 1, height: 1 } as const;

/** The tap that closes the card, back where it was opened. */
const CLOSE: Tap = { kind: "close" };

/** Returns a share as a style writes it, in percent. */
function percent(part: number, whole = 1): string {
  return `${String((part / whole) * 100)}%`;
}

/** Returns an area as a share of a box, as a style lays it out in percent. */
function shareOf(
  { x, y, width, height }: Area,
  box: { readonly width: number; readonly height: number },
): Readonly<Record<string, string>> {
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
 * (C17), while the player is at it: Liana, blinking now and then and,
 * where motion is allowed, wobbling now and then, beside her line, which
 * says what the card is about; then the cutaway of the house, a tile for
 * each place, the room the player is at ringed and said to be current,
 * each room's a picture of it as it is decorated, its lamps lit as it
 * keeps them, the Dressing room's the fuzzball as it is dressed (C15), and
 * the front door, ringed in its bell's Gold where the player isn't there,
 * its bell ringing now and then where motion is allowed, with the stars a
 * game has earned on its mat; and Close.
 *
 * A room's tile goes into the room, the Dressing room's to the dressing
 * room and the front door's to the front door, where the visits are
 * chosen, as the design's card has it, whether or not the player is
 * there; Close, Esc, a click beside the card and the tile of any other
 * place the player is at go back where it was opened.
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
  private readonly settings = inject(SettingsService);
  private readonly random = inject(GAME_RANDOM);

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
    const earned = starsEarned(this.game.game().progress.stars);
    return { shown: String(earned), said: count(earned, "star", "stars") };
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
      art ?? undefined,
    );
  });

  /** The card's pictures, made while it is open, or null while it is closed or the view's parts load. */
  private readonly pictures = computed<Pictures | null>(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (!this.open() || kit === null || palette === null) return null;
    const door = kit.HOUSE_CARD.ringingDoor(palette);
    return {
      cutaway: kit.HOUSE_CARD.cutaway(palette),
      places: {
        ...recordOf(ROOM_IDS, (room) => this.rooms[room]()),
        dressingRoom: this.dressed(),
        frontDoor: door.door,
      },
      bell: { body: door.bell, clapper: door.clapper },
      ring: kit.HOUSE_CARD.doorRing(palette),
    };
  });

  /** Liana's pictures on the card in the mode in use, while it is open and the view's parts have arrived, or null. */
  private readonly lianaPictures = computed<CardLiana | null>(() => {
    const kit = this.views.kit();
    if (!this.open() || kit === null) return null;
    return kit.HOUSE_CARD.liana(this.theme.mode());
  });

  /** Which of Liana's pictures the card shows as she moves. */
  private readonly lianaFrame = signal<LianaFrame>("rest");

  /** Liana's picture as she moves, or null while it is made. */
  protected readonly liana = computed(() => {
    const pictures = this.lianaPictures();
    if (pictures === null) return null;
    const frame = this.lianaFrame();
    return typeof frame === "number"
      ? (pictures.wobble[frame] ?? pictures.rest)
      : pictures[frame];
  });

  /** How far Liana's picture reaches past the square she stands in, as the custom property her picture reads, or none while the view's parts load. */
  protected readonly lianaReach = computed(() => {
    const kit = this.views.kit();
    return kit === null
      ? null
      : { "--liana-reach": String(kit.HOUSE_CARD.lianaReach) };
  });

  /** The colors the card is sewn in, Liana's berry's, as the custom properties the felt reads, or none while the view's parts load. */
  protected readonly thread = computed(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (kit === null || palette === null) return null;
    return threadStyle(kit.HOUSE_CARD.thread(palette));
  });

  /** What the card shows: the house, as the cutaway's shape and its picture, made while it is open, Liana's picture, and each place's tile, none while the view's parts load. */
  protected readonly card = computed(() => {
    const kit = this.views.kit();
    const pictures = this.pictures();
    const here = placeHere(this.game.game());
    return {
      house: kit === null ? null : houseStyle(kit, pictures?.cutaway ?? null),
      places: kit === null ? [] : this.placesOf(kit, here, pictures),
    };
  });

  constructor() {
    effect(() => {
      if (this.open()) this.house.need();
    });
    effect((onCleanup) => {
      const kit = this.views.kit();
      const pictures = this.lianaPictures();
      if (kit === null || pictures === null) return;
      const stop = moveLiana(
        kit.HOUSE_CARD.lianaMoves,
        pictures.wobble.length,
        !this.settings.lessMotion(),
        (frame) => {
          this.lianaFrame.set(frame);
        },
        this.random,
      );
      onCleanup(() => {
        stop();
        this.lianaFrame.set("rest");
      });
    });
  }

  /** Plays a place's tap. */
  protected go(tap: Tap): void {
    this.game.play(tap);
  }

  /** Closes the card, back where it was opened. */
  protected close(): void {
    this.game.play(CLOSE);
  }

  /** Returns each place's tile as the card shows it. */
  private placesOf(
    kit: ViewKit,
    here: HousePlace,
    pictures: Pictures | null,
  ): readonly ShownPlace[] {
    const { box, places, tiles, mat, bellTurnsAt } = kit.HOUSE_CARD;
    const door = {
      "--ring": pictures?.ring.ring ?? "transparent",
      "--ring-rim": pictures?.ring.rim ?? "transparent",
      "--bell-turns-at": `${percent(bellTurnsAt.x)} ${percent(bellTurnsAt.y)}`,
    };
    return places.map((id) => {
      const isDoor = id === "frontDoor";
      const style = shareOf(tiles[id], box);
      return {
        id,
        name: placeName(id),
        style: isDoor ? { ...style, ...door } : style,
        picture: pictures?.places[id] ?? null,
        tap: id === here && !isDoor ? CLOSE : placeTap(id),
        current: id === here ? "location" : null,
        ringed: isDoor,
        bell: isDoor ? (pictures?.bell ?? null) : null,
        mat: isDoor ? shareOf(mat, WHOLE) : null,
      };
    });
  }

  /** Returns a room's picture, made again only as the room, the palette or the house's drawings change, or null until they have arrived. */
  private roomPicture(room: RoomId): Signal<string | null> {
    const decor = computed(() => this.game.game().house[room]);
    return computed(() => {
      const kit = this.views.kit();
      const palette = this.palette();
      const art = this.house.art();
      if (kit === null || palette === null || art === null) return null;
      return kit.HOUSE_CARD.room(decor(), palette, art);
    });
  }
}
