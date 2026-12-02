import { ROOM_THINGS } from "../../rules/catalog/room_things";
import { designPalette } from "../../testing/design_palette";
import { type ShortDecor, decorOf } from "../../testing/rooms";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { luminance } from "../colors/deepen";
import { type RoomInking, answerInk, inksOf } from "./room_inks";

/** Returns a room as its things are inked, in the catalog's dyes, its decor written short, with the fur of a fuzzball standing in it where one does. */
function inking(
  short: ShortDecor,
  palette: ArtPalette,
  fur?: number,
): RoomInking {
  return { decor: decorOf(short), palette, dyes: ROOM_THINGS, fur };
}

/** Returns the inks a room's walls are drawn in. */
function wallInks(room: RoomInking): DyeInks {
  return inksOf(room.decor.walls, "walls", room);
}

/** Cotton white walls, a floor of boards, with a cotton window before them. */
const WHITE_WINDOW: ShortDecor = {
  walls: { id: "paint", dye: "cotton" },
  floor: "boards",
  window: { id: "squareWindow", dye: "cotton" },
};

describe("inksOf", () => {
  const light = designPalette("light");

  it("is a thing's dye where it was given one", () => {
    const room = inking({ walls: "paint", floor: "boards" }, light);

    expect(inksOf({ id: "sofa", dye: "pink" }, "big", room)).toBe(
      light.dyes.pink,
    );
  });

  it("is the dye a thing comes in where it was given none", () => {
    const room = inking({ walls: "paint", floor: "boards" }, light);

    expect(inksOf({ id: "sofa" }, "big", room)).toBe(
      light.dyes[ROOM_THINGS.sofa.dye],
    );
  });

  it("is the walls' dye where nothing pale stands before them", () => {
    const room = inking(
      { walls: { id: "paint", dye: "cotton" }, floor: "boards" },
      light,
    );

    expect(wallInks(room)).toBe(light.dyes.cotton);
  });

  it("deepens the walls in a light palette behind a pale thing before them", () => {
    const room = inking(WHITE_WINDOW, light);

    expect(luminance(wallInks(room).main)).toBeLessThan(
      luminance(light.dyes.cotton.main),
    );
  });

  it("deepens every shade of the walls alike", () => {
    const room = inking(WHITE_WINDOW, light);

    const deeper = wallInks(room);
    const { cotton } = light.dyes;
    expect(
      (["main", "dark", "light"] as const).map(
        (shade) => luminance(deeper[shade]) < luminance(cotton[shade]),
      ),
    ).toEqual([true, true, true]);
  });

  it("leaves the walls behind a pale thing that stands before the floor alone", () => {
    const room = inking(
      {
        walls: { id: "paint", dye: "cotton" },
        floor: "boards",
        rug: { id: "roundRug", dye: "cotton" },
      },
      light,
    );

    expect(wallInks(room)).toBe(light.dyes.cotton);
  });

  it("deepens the floor in a light palette behind the pale fur of a fuzzball standing in the room", () => {
    const short: ShortDecor = {
      walls: "paint",
      floor: { id: "boards", dye: "cotton" },
    };
    const room = inking(short, light, light.dyes.cotton.main);

    expect(
      luminance(inksOf(room.decor.floor, "floor", room).main),
    ).toBeLessThan(luminance(light.dyes.cotton.main));
  });

  it("deepens nothing in a dark palette", () => {
    const dark = designPalette("dark");
    const room = inking(WHITE_WINDOW, dark, dark.dyes.cotton.main);

    expect(wallInks(room)).toBe(dark.dyes.cotton);
  });

  it("deepens no thing but the walls and the floor", () => {
    const room = inking(
      { ...WHITE_WINDOW, rug: { id: "roundRug", dye: "cotton" } },
      light,
      light.dyes.cotton.main,
    );

    expect(inksOf({ id: "roundRug", dye: "cotton" }, "rug", room)).toBe(
      light.dyes.cotton,
    );
  });
});

describe("answerInk", () => {
  const palette = designPalette("dark");

  it.each([
    ["stars", palette.warning],
    ["drops", palette.dyes.blue.light],
    ["steam", palette.dyes.cotton.main],
  ] as const)("draws %s as the sketch's flying() draws them", (effect, ink) => {
    expect(answerInk(effect, palette)).toBe(ink);
  });
});
