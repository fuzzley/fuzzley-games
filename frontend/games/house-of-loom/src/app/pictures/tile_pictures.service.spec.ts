import { TestBed } from "@angular/core/testing";
import { svgImageOf } from "@fz/phaser/shapes";
import { paintRoles } from "@fz/style/testing";
import type { RoomThingId } from "../../rules/catalog/room_things";
import type { Game } from "../../rules/game/game";
import type { House } from "../../rules/house/decor";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import type { ArtPalette } from "../../view/art/art_palette";
import { STAGE_ROLES } from "../../view/colors/palette";
import { tilePicture } from "../../view/tiles/tile_pictures";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { VIEW_KIT } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { ROOM_ART } from "../../view/art/room/room_art";
import { HouseArtService } from "./house_art.service";
import { TilePicturesService } from "./tile_pictures.service";

/** Describes the service, and the game whose look its pictures show. */
interface Pictures {
  readonly pictures: TilePicturesService;
  readonly game: GameService;
}

/** Returns the service on a page painted in a dark palette, the view's parts arrived unless they're still loading, and the game's look given. */
async function picturesOf(
  game: Partial<Game> = {},
  kit: "arrived" | "loading" = "arrived",
): Promise<Pictures> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  if (kit === "loading") {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) },
      ],
    });
  } else {
    await TestBed.inject(ViewKitService).arrived;
  }
  const service = TestBed.inject(GameService);
  service.takeUp({ ...service.game(), ...game });
  return { pictures: TestBed.inject(TilePicturesService), game: service };
}

/** Returns the stage's palette in the page's colors. */
function palette(): ArtPalette {
  return TestBed.inject(StagePaletteService).paletteOf(VIEW_KIT)();
}

describe("TilePicturesService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows no picture while the view's parts load", async () => {
    const { pictures } = await picturesOf({}, "loading");

    expect(pictures.pictureOf("crown")).toBeUndefined();
  });

  it("shows a tile's picture as the view draws it, in the palette in use", async () => {
    const { pictures, game } = await picturesOf();
    const { look, house } = game.game();

    const shown = pictures.pictureOf("cut:curly");

    const drawn = tilePicture(
      { kind: "cut", id: "curly" },
      { look, house },
      palette(),
      undefined,
    );
    expect(shown).toBe(drawn && svgImageOf(drawn));
  });

  it("keeps a picture once made, for the next time its page shows", async () => {
    const { pictures } = await picturesOf();
    const first = pictures.pictureOf("crown");
    const kit = vi.spyOn(VIEW_KIT, "tileImageOf");

    const again = pictures.pictureOf("crown");

    expect([again, kit.mock.calls.length]).toEqual([first, 0]);
  });

  it("makes a fur's tile again as the look's fur changes", async () => {
    const { pictures, game } = await picturesOf();
    const blue = pictures.pictureOf("cut:curly");

    game.takeUp({ ...game.game(), look: lookOf({ dye: "gold" }) });

    expect(pictures.pictureOf("cut:curly")).not.toBe(blue);
  });

  it("shows a room's tile once the house's drawings, which it asks for, arrive", async () => {
    const { pictures } = await picturesOf();
    const house = TestBed.inject(HouseArtService);
    const before = pictures.pictureOf("room:bath");

    await vi.waitFor(() => {
      expect(house.art()).toBe(ROOM_ART);
    }, CHUNK_WAIT);

    expect([before, pictures.pictureOf("room:bath")]).toEqual([
      undefined,
      expect.stringMatching(/^data:image\/svg\+xml,/),
    ]);
  });

  describe("a room's tile on the backdrop's shelf", () => {
    /** Returns the house with the parlor's walls those given. */
    function walled(walls: RoomThingId): House {
      return {
        ...NEW_HOUSE,
        parlor: { ...NEW_HOUSE.parlor, walls: { id: walls } },
      };
    }

    /** Shows the parlor's tile with the parlor walled by each given in turn, once the house's drawings have arrived, and returns how many pictures were made. */
    async function shownWalled(walls: readonly RoomThingId[]): Promise<number> {
      const { pictures, game } = await picturesOf();
      pictures.pictureOf("room:parlor");
      await vi.waitFor(() => {
        expect(TestBed.inject(HouseArtService).art()).toBe(ROOM_ART);
      }, CHUNK_WAIT);
      const made = vi.spyOn(VIEW_KIT, "tileImageOf");
      for (const each of walls) {
        game.takeUp({ ...game.game(), house: walled(each) });
        pictures.pictureOf("room:parlor");
      }
      return made.mock.calls.length;
    }

    it("shows the room as it is decorated", async () => {
      const { pictures, game } = await picturesOf();
      pictures.pictureOf("room:parlor");
      await vi.waitFor(() => {
        expect(TestBed.inject(HouseArtService).art()).toBe(ROOM_ART);
      }, CHUNK_WAIT);
      const before = pictures.pictureOf("room:parlor");

      game.takeUp({ ...game.game(), house: walled("dots") });

      expect(pictures.pictureOf("room:parlor")).not.toBe(before);
    });

    it("keeps the room as it was decorated lately, made once", async () => {
      expect(
        await shownWalled(["paint", "stripes", "dots", "paint", "stripes"]),
      ).toBe(3);
    });

    it("keeps a room shown again as its newest, letting the oldest go past 4", async () => {
      expect(
        await shownWalled([
          "paint",
          "stripes",
          "dots",
          "panels",
          "paint",
          "woven",
          "paint",
        ]),
      ).toBe(5);
    });

    it("lets go of the room as it was decorated before its newest 4", async () => {
      expect(
        await shownWalled([
          "paint",
          "stripes",
          "dots",
          "panels",
          "woven",
          "paint",
        ]),
      ).toBe(6);
    });
  });

  describe("a room thing's tile", () => {
    /** The parlor, its rug's shelf open. */
    const IN_PARLOR: Partial<Game> = {
      place: { kind: "room", room: "parlor", part: "rug" },
    };

    it("shows once the house's drawings, which it asks for, arrive, as the view draws it in the room's dye", async () => {
      const { pictures, game } = await picturesOf(IN_PARLOR);
      const house = TestBed.inject(HouseArtService);
      const before = pictures.roomPictureOf("braided");

      await vi.waitFor(() => {
        expect(house.art()).toBe(ROOM_ART);
      }, CHUNK_WAIT);

      expect([before, pictures.roomPictureOf("braided")]).toEqual([
        undefined,
        VIEW_KIT.roomTileImageOf(
          "braided",
          game.game().house.parlor,
          palette(),
          ROOM_ART,
        ),
      ]);
    });

    it("shows no picture while the player is in no room", async () => {
      const { pictures } = await picturesOf();

      expect(pictures.roomPictureOf("braided")).toBeUndefined();
    });

    it("shows no picture while the view's parts load", async () => {
      const { pictures } = await picturesOf(IN_PARLOR, "loading");

      expect(pictures.roomPictureOf("braided")).toBeUndefined();
    });
  });
});
