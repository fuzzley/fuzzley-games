import { recordOf } from "@fz/core/records";
import { cssHex } from "@fz/phaser/color";
import type { GroupCommand, Matrix, PaintCommand } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import { ROOM_IDS, ROOMS } from "../../rules/catalog/rooms";
import type { Decor, House } from "../../rules/house/decor";
import { roomSetting } from "../../rules/house/room_backdrop";
import type { Look } from "../../rules/look/look";
import { designPalette, paletteForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { boxPath } from "../art/kit";
import { ROOM_ART } from "../art/room/room_art";
import type { Face } from "../art/faces";
import { FEEL } from "../moment/feel";
import {
  DOLL_LAYERS,
  type RoomArtOf,
  dollLayers,
  roomDrawing,
  stageDrawing,
  stageOutline,
} from "./stage_drawing";
import { STAGE_LAYERS } from "./stage_layers";
import { type StagePlace, stageLayout } from "./stage_layout";
import type { OnStage } from "./stage_view";

/** The design's look, whose doll and stage the port's are held to. */
const LOOK = "art/look.mjs";

/** Each room thing's drawing, as the shell hands ROOM_ART in once it has loaded it. */
const ROOM_ART_OF: RoomArtOf = (id) => ROOM_ART[id];

/** Looks the doll is held to the design in, by name: bare, dressed in every slot, seated and Frizzy, and dyed things. */
const LOOKS = {
  bare: lookOf({}),
  dressed: lookOf({
    cut: "spiky",
    dye: "teal",
    hat: "beanie",
    glasses: "starSpecs",
    face: "cheeks",
    neck: "cape",
    clingers: ["daisy", "leaf", "ladybug"],
  }),
  seated: lookOf({
    seat: "cloud",
    charge: 3,
    pattern: "stripes",
    second: "gold",
  }),
  dyed: lookOf({
    cut: "curly",
    dye: "gold",
    pattern: "dipped",
    second: "lime",
    charge: 2,
    hat: { id: "topHat", dye: "pink" },
    neck: { id: "scarf", dye: "blue" },
    seat: { id: "cauldron", dye: "violet" },
  }),
} as const satisfies Readonly<Record<string, Look>>;

/** Each look the doll is held in, in each of the design's palettes. */
const CASES = Object.entries(LOOKS).flatMap(([name, look]) =>
  (["dark", "light"] as const).map((mode) => [name, mode, look] as const),
);

/** A room of only the things a room's shell is drawn with, Cotton white walls, a white window and a lit lamp, whose art has landed. */
const SHELL: Decor = decorOf({
  walls: { id: "paint", dye: "cotton" },
  floor: "boards",
  window: { id: "squareWindow", dye: "cotton" },
  hanging: "clock",
  above: { id: "pendant", lit: true },
});

/** The house as a game finds it, its bath decorated as {@link SHELL}. */
const HOUSE: House = {
  ...recordOf(ROOM_IDS, (id) => ROOMS[id].decor),
  bath: SHELL,
};

/** Returns lines of marks without the groups that hold nothing, as the design writes a seat's group about a part a seat lacks. */
function withoutEmptyGroups(lines: readonly string[]): readonly string[] {
  const depth = (line: string | undefined): number =>
    line === undefined ? -1 : line.length - line.trimStart().length;
  return lines.filter(
    (line, i) =>
      !line.trimStart().startsWith("group") ||
      depth(lines[i + 1]) > depth(line),
  );
}

/** Returns the marks the design's dollSvg() draws of a look in its own palette of a mode, making a face. */
async function designDollMarks(
  look: Look,
  mode: ColorMode,
  face: Face = "rest",
): Promise<readonly string[]> {
  return withoutEmptyGroups(
    await designMarks(LOOK, "dollSvg", look, await paletteForDesign(mode), {
      face,
    }),
  );
}

/** Returns the marks the design's stageSvg() draws of a look in its own palette of a mode, its corners square, with its options and posed. */
async function designStageMarks(
  look: Look,
  mode: ColorMode,
  options: Readonly<Record<string, unknown>> = {},
  pose: Readonly<Record<string, unknown>> = {},
): Promise<readonly string[]> {
  return withoutEmptyGroups(
    await designMarks(
      LOOK,
      "stageSvg",
      look,
      await paletteForDesign(mode),
      pose,
      { corner: 0, ...options },
    ),
  );
}

/** Returns a command as the group it is, or throws where it is none. */
function groupOf(command: PaintCommand | undefined): GroupCommand {
  if (command?.kind !== "group") {
    throw new TypeError(`A ${command?.kind ?? "missing"} command is no group.`);
  }
  return command;
}

/** Returns the matrix that takes a point through one matrix, then through another it lies in. */
function within(outer: Matrix, inner: Matrix): Matrix {
  const [a, b, c, d, e, f] = outer;
  const [a2, b2, c2, d2, e2, f2] = inner;
  return [
    a * a2 + c * b2,
    b * a2 + d * b2,
    a * c2 + c * d2,
    b * c2 + d * d2,
    a * e2 + c * f2 + e,
    b * e2 + d * f2 + f,
  ];
}

/** Returns numbers each to a thousandth, so two ways of reckoning one read alike. */
function thousandths(numbers: readonly number[]): readonly number[] {
  return numbers.map((n) => Math.round(n * 1000) / 1000);
}

/** Returns the matrix that takes the fuzzball's units to the stage's in a drawing of the stage: its ground's, then its feet's. */
function dollMatrix(stage: readonly PaintCommand[]): readonly number[] {
  const ground = groupOf(groupOf(stage[0]).commands.at(-1));
  const feet = groupOf(ground.commands.at(-1));
  return thousandths(within(ground.transform, feet.transform));
}

describe("DOLL_LAYERS", () => {
  it("is the run of the stage's layers from a seat's part behind the fuzzball to its part in front", () => {
    const from = STAGE_LAYERS.indexOf("seatBehind");
    const to = STAGE_LAYERS.indexOf("seat");

    expect(DOLL_LAYERS).toEqual(STAGE_LAYERS.slice(from, to + 1));
  });
});

describe("dollLayers", () => {
  it.each(CASES)(
    "draws the %s look on the %s palette, a layer at a time, as the design's dollSvg() does",
    async (_name, mode, look) => {
      const palette = designPalette(mode);

      const layers = dollLayers(look, palette, FEEL);

      expect(portMarks(DOLL_LAYERS.flatMap((layer) => layers[layer]))).toEqual(
        await designDollMarks(look, mode),
      );
    },
  );

  it("makes the face it is given, as the design's dollSvg() does", async () => {
    const palette = designPalette("dark");

    const layers = dollLayers(LOOKS.dressed, palette, FEEL, "happy");

    expect(portMarks(DOLL_LAYERS.flatMap((layer) => layers[layer]))).toEqual(
      await designDollMarks(LOOKS.dressed, "dark", "happy"),
    );
  });

  it("presses the fur flat under a hat that presses it", () => {
    const palette = designPalette("dark");

    const [under, bare] = [lookOf({ hat: "beanie" }), lookOf({})].map(
      (look) => dollLayers(look, palette, FEEL).fur,
    );

    expect(under).not.toEqual(bare);
  });

  it("leaves the fur standing under a hat that presses none", () => {
    const palette = designPalette("dark");

    const [under, bare] = [lookOf({ hat: "earmuffs" }), lookOf({})].map(
      (look) => dollLayers(look, palette, FEEL).fur,
    );

    expect(under).toEqual(bare);
  });

  it("grows each clinger to the feel's size stuck in the fur", () => {
    const palette = designPalette("dark");
    const look = lookOf({ clingers: ["daisy"] });

    const [clinger] = dollLayers(look, palette, {
      ...FEEL,
      clingerSize: 2,
    }).clingers;

    const [a, b, c, d] = groupOf(clinger).transform;
    expect(a * d - b * c).toBeCloseTo(4);
  });
});

describe("roomDrawing", () => {
  it("draws a room behind white fur in the light palette as the design's roomSvg() does, its white walls deepened and its lamp lit", async () => {
    const palette = designPalette("light");
    const white = palette.dyes.cotton.main;

    const drawn = roomDrawing(SHELL, palette, ROOM_ART_OF, white);

    expect(portMarks(drawn)).toEqual(
      await designMarks(
        "art/room.mjs",
        "roomSvg",
        SHELL,
        await paletteForDesign("light"),
        {},
        cssHex(white),
      ),
    );
  });

  it.each(["dark", "light"] as const)(
    "draws a room alone on the %s palette as the design's roomSvg() does, for a tile of the house card",
    async (mode) => {
      const palette = designPalette(mode);

      const drawn = roomDrawing(SHELL, palette, ROOM_ART_OF);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          "art/room.mjs",
          "roomSvg",
          SHELL,
          await paletteForDesign(mode),
        ),
      );
    },
  );

  it("casts no light from a thing that has none to cast", () => {
    const palette = designPalette("dark");
    const lit = decorOf({ walls: { id: "paint", lit: true }, floor: "boards" });

    const drawn = roomDrawing(lit, palette, ROOM_ART_OF);

    expect(drawn).toEqual(
      roomDrawing(
        decorOf({ walls: "paint", floor: "boards" }),
        palette,
        ROOM_ART_OF,
      ),
    );
  });
});

describe("stageDrawing", () => {
  it.each([
    ["beach", "light", LOOKS.bare],
    ["plain", "light", lookOf({ dye: "cotton" })],
    ["party", "dark", LOOKS.dressed],
    ["meadow", "light", LOOKS.seated],
    ["stage", "dark", LOOKS.dyed],
  ] as const)(
    "draws a look on the %s backdrop on the %s palette as the design's stageSvg() does",
    async (backdrop, mode, look) => {
      const palette = designPalette(mode);
      const on: OnStage = {
        kind: "look",
        look: { ...look, backdrop },
        house: HOUSE,
      };

      const drawn = stageDrawing(on, palette, { rounding: 0, feel: FEEL });

      expect(portMarks(drawn)).toEqual(
        await designStageMarks({ ...look, backdrop }, mode),
      );
    },
  );

  it("draws a look in a room of the house, its fur deepening the room's white walls, as the design's stageSvg() does", async () => {
    const palette = designPalette("light");
    const look = lookOf({ dye: "cotton", backdrop: roomSetting("bath") });
    const on: OnStage = { kind: "look", look, house: HOUSE };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      roomArt: ROOM_ART_OF,
    });

    expect(portMarks(drawn)).toEqual(
      await designStageMarks(look, "light", { house: HOUSE }),
    );
  });

  it("draws the fuzzball small in a room being decorated, as the design's stageSvg() does", async () => {
    const palette = designPalette("dark");
    const on: OnStage = {
      kind: "room",
      room: "bath",
      decor: SHELL,
      look: LOOKS.dressed,
    };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      roomArt: ROOM_ART_OF,
    });

    expect(portMarks(drawn)).toEqual(
      await designStageMarks(LOOKS.dressed, "dark", {
        room: SHELL,
        small: true,
      }),
    );
  });

  it("makes the face it is given, as the picture does", async () => {
    const palette = designPalette("light");
    const look = lookOf({ backdrop: "snow" });
    const on: OnStage = { kind: "look", look, house: HOUSE };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      face: "happy",
    });

    expect(portMarks(drawn)).toEqual(
      await designStageMarks(look, "light", {}, { face: "happy" }),
    );
  });

  it("throws where it shows a room and no room's drawings were handed in", () => {
    const palette = designPalette("dark");
    const on: OnStage = {
      kind: "room",
      room: "bath",
      decor: SHELL,
      look: LOOKS.bare,
    };

    expect(() =>
      stageDrawing(on, palette, { rounding: 0, feel: FEEL }),
    ).toThrow(RangeError);
  });

  it("clips the stage to its round corners", () => {
    const palette = designPalette("dark");
    const on: OnStage = { kind: "look", look: LOOKS.bare, house: HOUSE };

    const [stage] = stageDrawing(on, palette, { rounding: 30, feel: FEEL });

    expect(groupOf(stage).clip).toEqual({ d: stageOutline(30) });
  });

  it.each([
    ["dressingRoom", false, { kind: "look", look: LOOKS.bare, house: HOUSE }],
    ["dressingRoom", true, { kind: "look", look: LOOKS.seated, house: HOUSE }],
    [
      "room",
      false,
      { kind: "room", room: "bath", decor: SHELL, look: LOOKS.bare },
    ],
    [
      "room",
      true,
      { kind: "room", room: "bath", decor: SHELL, look: LOOKS.seated },
    ],
  ] as const satisfies readonly (readonly [StagePlace, boolean, OnStage])[])(
    "sets the fuzzball in the %s, seated %s, where stageLayout() places it",
    (place, seated, on) => {
      const palette = designPalette("dark");
      const viewport = {
        width: 800,
        height: 800,
        pixelRatio: 2,
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      };
      const { fuzzball } = stageLayout(viewport, place);
      const { x, y, scale } = seated ? fuzzball.seated : fuzzball.standing;

      const drawn = stageDrawing(on, palette, {
        rounding: 0,
        feel: FEEL,
        roomArt: ROOM_ART_OF,
      });

      expect(dollMatrix(drawn)).toEqual(
        thousandths([scale, 0, 0, scale, x, y]),
      );
    },
  );
});

describe("stageOutline", () => {
  it("is the stage's square where its corners are square", () => {
    expect(stageOutline(0)).toBe(boxPath(-200, -200, 400, 400));
  });

  it("rounds each corner to its radius", () => {
    expect(stageOutline(30)).toBe(
      "M-170 -200 H170 A30 30 0 0 1 200 -170 V170 A30 30 0 0 1 170 200 H-170 A30 30 0 0 1 -200 170 V-170 A30 30 0 0 1 -170 -200 Z",
    );
  });

  it("rounds no corner further than half the stage's side, as an SVG rectangle rounds them", () => {
    expect(stageOutline(260)).toBe(stageOutline(200));
  });
});
