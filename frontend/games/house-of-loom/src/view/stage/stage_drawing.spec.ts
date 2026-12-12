import { keysOf, recordOf } from "@fz/core/records";
import type { GroupCommand, Matrix, PaintCommand } from "@fz/phaser/shapes";
import { ROOM_IDS, ROOMS } from "../../rules/catalog/rooms";
import type { Decor, House } from "../../rules/house/decor";
import { type Look, roomSetting } from "../../rules/look/look";
import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { portMarks } from "../../testing/svg_marks";
import { boxPath } from "../art/kit";
import { ROOM_ART } from "../art/room/room_art";
import { FEEL } from "../moment/feel";
import {
  DOLL_LAYERS,
  dollLayers,
  roomDrawing,
  stageDrawing,
  stageOutline,
} from "./stage_drawing";
import { STAGE_LAYERS } from "./stage_layers";
import { type StagePlace, stageLayout } from "./stage_layout";
import type { OnStage } from "./stage_view";

/** Looks the doll is held in, by name: bare, dressed in every slot, seated and Frizzy, and dyed things. */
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

/** Each look the doll is held in, in each reference palette mode. */
const CASES = keysOf(LOOKS).flatMap((name) =>
  (["dark", "light"] as const).map(
    (mode) => [name, mode, LOOKS[name]] as const,
  ),
);

/** A room of only the things a room's shell is drawn with, Cotton white walls, a white window and a lit lamp. */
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
    "draws the %s look on the %s palette, a layer at a time, matching its pinned marks",
    (name, mode, look) => {
      const palette = referencePalette(mode);

      const layers = dollLayers(look, palette, FEEL);

      expect(
        canonicalDigest(
          portMarks(DOLL_LAYERS.flatMap((layer) => layers[layer])),
        ),
      ).toBe(ART_MARKS.stageDrawing.doll[name][mode]);
    },
  );

  it("makes the face it is given, matching its pinned marks", () => {
    const palette = referencePalette("dark");

    const layers = dollLayers(LOOKS.dressed, palette, FEEL, "happy");

    expect(
      canonicalDigest(portMarks(DOLL_LAYERS.flatMap((layer) => layers[layer]))),
    ).toBe(ART_MARKS.stageDrawing.dollDressedHappyDark);
  });

  it("presses the fur flat under a hat that presses it", () => {
    const palette = referencePalette("dark");

    const [under, bare] = [lookOf({ hat: "beanie" }), lookOf({})].map(
      (look) => dollLayers(look, palette, FEEL).fur,
    );

    expect(under).not.toEqual(bare);
  });

  it("leaves the fur standing under a hat that presses none", () => {
    const palette = referencePalette("dark");

    const [under, bare] = [lookOf({ hat: "earmuffs" }), lookOf({})].map(
      (look) => dollLayers(look, palette, FEEL).fur,
    );

    expect(under).toEqual(bare);
  });

  it("grows each clinger to the feel's size stuck in the fur", () => {
    const palette = referencePalette("dark");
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
  it("draws a room behind white fur in the light palette matching its pinned marks, its white walls deepened and its lamp lit", () => {
    const palette = referencePalette("light");
    const white = palette.dyes.cotton.main;

    const drawn = roomDrawing(SHELL, palette, ROOM_ART, white);

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.stageDrawing.roomShellBehindWhite,
    );
  });

  it.each(["dark", "light"] as const)(
    "draws a room alone on the %s palette matching its pinned marks, for a tile of the house card",
    (mode) => {
      const palette = referencePalette(mode);

      const drawn = roomDrawing(SHELL, palette, ROOM_ART);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.stageDrawing.roomShellAlone[mode],
      );
    },
  );

  it("casts no light from a thing that has none to cast", () => {
    const palette = referencePalette("dark");
    const lit = decorOf({ walls: { id: "paint", lit: true }, floor: "boards" });

    const drawn = roomDrawing(lit, palette, ROOM_ART);

    expect(drawn).toEqual(
      roomDrawing(
        decorOf({ walls: "paint", floor: "boards" }),
        palette,
        ROOM_ART,
      ),
    );
  });
});

describe("stageDrawing", () => {
  it.each([
    ["beach", "light", LOOKS.bare, 0],
    ["plain", "light", lookOf({ dye: "cotton" }), 1],
    ["party", "dark", LOOKS.dressed, 2],
    ["meadow", "light", LOOKS.seated, 3],
    ["stage", "dark", LOOKS.dyed, 4],
  ] as const)(
    "draws a look on the %s backdrop on the %s palette matching its pinned marks",
    (backdrop, mode, look, index) => {
      const palette = referencePalette(mode);
      const on: OnStage = {
        kind: "look",
        look: { ...look, backdrop },
        house: HOUSE,
      };

      const drawn = stageDrawing(on, palette, { rounding: 0, feel: FEEL });

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.stageDrawing.backdrops[index],
      );
    },
  );

  it("draws a look in a room of the house, its fur deepening the room's white walls, matching its pinned marks", () => {
    const palette = referencePalette("light");
    const look = lookOf({ dye: "cotton", backdrop: roomSetting("bath") });
    const on: OnStage = { kind: "look", look, house: HOUSE };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      roomArt: ROOM_ART,
    });

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.stageDrawing.inRoomBathWhite,
    );
  });

  it("draws the fuzzball small in a room being decorated matching its pinned marks", () => {
    const palette = referencePalette("dark");
    const on: OnStage = {
      kind: "room",
      room: "bath",
      decor: SHELL,
      look: LOOKS.dressed,
    };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      roomArt: ROOM_ART,
    });

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.stageDrawing.smallInRoomBathDark,
    );
  });

  it("makes the face it is given, as the picture does, matching its pinned marks", () => {
    const palette = referencePalette("light");
    const look = lookOf({ backdrop: "snow" });
    const on: OnStage = { kind: "look", look, house: HOUSE };

    const drawn = stageDrawing(on, palette, {
      rounding: 0,
      feel: FEEL,
      face: "happy",
    });

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.stageDrawing.snowHappyLight,
    );
  });

  it("throws where it shows a room and no room's drawings were handed in", () => {
    const palette = referencePalette("dark");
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
    const palette = referencePalette("dark");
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
      const palette = referencePalette("dark");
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
        roomArt: ROOM_ART,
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
