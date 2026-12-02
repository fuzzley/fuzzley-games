import { svgOf } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import { BACKDROP_IDS } from "../../rules/catalog/backdrops";
import { CHARGE_LEVELS } from "../../rules/catalog/charges";
import { CUT_IDS } from "../../rules/catalog/cuts";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { PATTERN_IDS } from "../../rules/catalog/patterns";
import { ROOM_IDS } from "../../rules/catalog/rooms";
import { THING_IDS, WARDROBE } from "../../rules/catalog/wardrobe";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { designPalette } from "../../testing/design_palette";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { body } from "../art/doll";
import { type ThingDrawing, pictureOf } from "../art/drawing";
import { eyes } from "../art/eyes";
import { PLATE, platedPicture } from "../art/plates";
import { ROOM_ART } from "../art/room/room_art";
import { THING_ART } from "../art/things";
import {
  CHARGE_VIEW,
  DYE_VIEW,
  FUR_VIEW,
  SCENE_CUT,
  type TileSetting,
  type TileTap,
  tileKey,
  tilePicture,
} from "./tile_pictures";

/** Every tile of the shelves, as the tap it plays. */
const EVERY_TILE: readonly TileTap[] = [
  ...THING_IDS.map((id) => ({ kind: "thing", id }) as const),
  ...CUT_IDS.map((id) => ({ kind: "cut", id }) as const),
  ...DYE_IDS.map((id) => ({ kind: "dye", id }) as const),
  ...PATTERN_IDS.map((id) => ({ kind: "pattern", id }) as const),
  ...CHARGE_LEVELS.map((id) => ({ kind: "charge", id }) as const),
  ...BACKDROP_IDS.map((id) => ({ kind: "backdrop", id }) as const),
  ...ROOM_IDS.map((id) => ({ kind: "backdrop", id: `room:${id}` }) as const),
];

/** The most a tile's picture is as SVG, in bytes: §9's 16 KB. */
const MOST_BYTES = 16 * 1024;

/** A plain fuzzball in the house as a game finds it. */
const PLAIN: TileSetting = { look: lookOf({}), house: NEW_HOUSE };

/** Returns a room thing's drawing, as the house's art gives it. */
const roomArt = (id: keyof typeof ROOM_ART): (typeof ROOM_ART)[typeof id] =>
  ROOM_ART[id];

/** Returns how many bytes a picture is as SVG. */
function bytesOf(tile: TileTap, mode: ColorMode): number {
  const picture = tilePicture(tile, PLAIN, designPalette(mode), roomArt);
  return picture === null ? 0 : new TextEncoder().encode(svgOf(picture)).length;
}

describe("tilePicture", () => {
  it.each(["light", "dark"] as const)(
    "draws every tile in at most 16 KB of SVG in a %s palette",
    (mode) => {
      const over = EVERY_TILE.filter(
        (tile) => bytesOf(tile, mode) > MOST_BYTES,
      );

      expect(over).toEqual([]);
    },
  );

  it("draws a thing in its own dye, on its plate, where the look doesn't have it on", () => {
    const palette = designPalette("light");

    expect(
      tilePicture({ kind: "thing", id: "crown" }, PLAIN, palette, undefined),
    ).toEqual(
      platedPicture(THING_ART.crown, palette.dyes[WARDROBE.crown.dye], palette),
    );
  });

  it("draws a thing the look has on in the dye it was given", () => {
    const palette = designPalette("dark");
    const look = lookOf({ hat: { id: "crown", dye: "teal" } });

    expect(
      tilePicture(
        { kind: "thing", id: "crown" },
        { ...PLAIN, look },
        palette,
        undefined,
      ),
    ).toEqual(platedPicture(THING_ART.crown, palette.dyes.teal, palette));
  });

  it("draws a thing with its part behind the fuzzball, as a seat's", () => {
    const palette = designPalette("dark");
    const cushion: ThingDrawing = THING_ART.cushion;
    const dye = palette.dyes[WARDROBE.cushion.dye];

    expect(
      tilePicture({ kind: "thing", id: "cushion" }, PLAIN, palette, undefined),
    ).toEqual(
      platedPicture(
        {
          view: cushion.view,
          draw: () => [
            ...(cushion.behind?.(dye, palette) ?? []),
            ...cushion.draw(dye, palette),
          ],
        },
        dye,
        palette,
      ),
    );
  });

  it("draws a clinger smaller than a thing worn, in the dye of the last of its kind stuck", () => {
    const palette = designPalette("dark");
    const look = lookOf({
      clingers: [
        { id: "daisy", dye: "gold" },
        { id: "daisy", dye: "pink" },
      ],
    });
    const [, , half] = THING_ART.daisy.view;

    const picture = tilePicture(
      { kind: "thing", id: "daisy" },
      { ...PLAIN, look },
      palette,
      undefined,
    );

    expect(picture).toEqual(
      platedPicture(
        { ...THING_ART.daisy, view: [0, 0, half / 0.72] },
        palette.dyes.pink,
        palette,
      ),
    );
    expect(picture?.width).toBeCloseTo((2 * half * PLATE.reach) / 0.72);
  });

  it("draws a cut on a fuzzball in the look's dye, Soft and plain", () => {
    const palette = designPalette("light");
    const look = lookOf({ dye: "gold", pattern: "spots", charge: 3 });

    expect(
      tilePicture(
        { kind: "cut", id: "curly" },
        { ...PLAIN, look },
        palette,
        undefined,
      ),
    ).toEqual(
      pictureOf(FUR_VIEW, [
        ...body({ cut: "curly", charge: 1, dye: palette.dyes.gold }),
        ...eyes("rest", palette),
      ]),
    );
  });

  it("draws a dye on a smooth fuzzball", () => {
    const palette = designPalette("light");

    expect(
      tilePicture({ kind: "dye", id: "teal" }, PLAIN, palette, undefined),
    ).toEqual(
      pictureOf(DYE_VIEW, [
        ...body({ cut: "smooth", charge: 1, dye: palette.dyes.teal }),
        ...eyes("rest", palette),
      ]),
    );
  });

  it("draws a pattern on the look's fur, in its second dye", () => {
    const palette = designPalette("dark");
    const look = lookOf({ cut: "spiky", dye: "coral", second: "lime" });

    expect(
      tilePicture(
        { kind: "pattern", id: "stripes" },
        { ...PLAIN, look },
        palette,
        undefined,
      ),
    ).toEqual(
      pictureOf(FUR_VIEW, [
        ...body({
          cut: "spiky",
          charge: 1,
          dye: palette.dyes.coral,
          pattern: "stripes",
          second: palette.dyes.lime,
        }),
        ...eyes("rest", palette),
      ]),
    );
  });

  it("draws a static level on the look's fur, from further off, as Frizzy stands out", () => {
    const palette = designPalette("dark");
    const look = lookOf({ cut: "curly", dye: "violet" });

    expect(
      tilePicture(
        { kind: "charge", id: 3 },
        { ...PLAIN, look },
        palette,
        undefined,
      ),
    ).toEqual(
      pictureOf(CHARGE_VIEW, [
        ...body({ cut: "curly", charge: 3, dye: palette.dyes.violet }),
        ...eyes("rest", palette),
      ]),
    );
  });

  it.each([
    ["a backdrop", "beach"],
    ["a room", "room:bedroom"],
  ] as const)("cuts %s to the tile, wider than tall", (_, id) => {
    const picture = tilePicture(
      { kind: "backdrop", id },
      PLAIN,
      designPalette("dark"),
      roomArt,
    );

    expect([picture?.width, picture?.height]).toEqual([400, SCENE_CUT.height]);
  });

  it("draws no room until the house's drawings are handed in", () => {
    expect(
      tilePicture(
        { kind: "backdrop", id: "room:bath" },
        PLAIN,
        designPalette("dark"),
        undefined,
      ),
    ).toBeNull();
  });
});

describe("tileKey", () => {
  it.each<[string, TileTap, TileSetting]>([
    [
      "a thing given another dye",
      { kind: "thing", id: "crown" },
      { ...PLAIN, look: lookOf({ hat: { id: "crown", dye: "teal" } }) },
    ],
    [
      "a cut on fur of another dye",
      { kind: "cut", id: "curly" },
      { ...PLAIN, look: lookOf({ dye: "gold" }) },
    ],
    [
      "a pattern in another second dye",
      { kind: "pattern", id: "tips" },
      { ...PLAIN, look: lookOf({ second: "lime" }) },
    ],
    [
      "a pattern on another cut",
      { kind: "pattern", id: "tips" },
      { ...PLAIN, look: lookOf({ cut: "spiky" }) },
    ],
    [
      "a static level on fur of another dye",
      { kind: "charge", id: 2 },
      { ...PLAIN, look: lookOf({ dye: "pink" }) },
    ],
    [
      "a room decorated otherwise",
      { kind: "backdrop", id: "room:bath" },
      {
        ...PLAIN,
        house: {
          ...NEW_HOUSE,
          bath: decorOf({ walls: "paint", floor: "boards" }),
        },
      },
    ],
  ])("keeps %s apart", (_, tile, setting) => {
    expect(tileKey(tile, setting)).not.toBe(tileKey(tile, PLAIN));
  });

  it.each<[string, TileTap, TileSetting]>([
    [
      "a dye on any fur",
      { kind: "dye", id: "teal" },
      { ...PLAIN, look: lookOf({ dye: "gold", cut: "spiky" }) },
    ],
    [
      "a backdrop behind any fur",
      { kind: "backdrop", id: "beach" },
      { ...PLAIN, look: lookOf({ dye: "gold" }) },
    ],
    [
      "a thing the look doesn't have on, whatever else it wears",
      { kind: "thing", id: "crown" },
      { ...PLAIN, look: lookOf({ hat: "beanie", dye: "pink" }) },
    ],
  ])("keeps one picture for %s", (_, tile, setting) => {
    expect(tileKey(tile, setting)).toBe(tileKey(tile, PLAIN));
  });
});
