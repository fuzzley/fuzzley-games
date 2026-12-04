import type { Insets } from "@fz/phaser/insets";
import { viewport } from "@fz/phaser/testing/pure";
import { keysOf, recordOf } from "@fz/core/records";
import { ROOM_IDS } from "../../rules/catalog/rooms";
import { BARE } from "../../rules/look/look";
import { decorOf } from "../../testing/rooms";
import { designPart } from "../../testing/design_files";
import { SPOT_BOXES } from "../art/room/plan";
import {
  IN_ROOM,
  MOCK_STAGES,
  ON_STAGE,
  type StagePlace,
  fuzzballGround,
  fuzzballCssPoint,
  fuzzballPoint,
  placeOf,
  stageLayout,
} from "./stage_layout";

/** The design's screen, from where it lays out a shape to where it turns a place into the doll's units. */
const SCREEN = designPart(
  "sketch/room/screen.mjs",
  "export function layoutOf(shape) {",
  "export function toDoll(",
);

/** The design's screen, where it draws the stage and the buttons at its corners. */
const DRAW_STAGE = designPart(
  "sketch/room/screen.mjs",
  "function drawStage(room, hits) {",
  "}",
);

/** The design's look, where it sets the fuzzball on its stage and in a room. */
const LOOK = designPart(
  "art/look.mjs",
  "export const ON_STAGE",
  "export const IN_ROOM",
);

/** A room with painted walls and a floor of boards, and nothing more. */
const PLAIN = decorOf({ walls: "paint", floor: "boards" });

/** The pixel ratios a stage is laid out at, the layout check's 2 among them. */
const RATIOS = [1, 1.5, 2, 2.625, 3] as const;

/** The ratios at which each of the mocks' places falls on a whole device pixel, so a stage laid out there lies just where the mock's does. */
const MOCK_RATIOS = [1, 1.5, 2, 3] as const;

/** The shapes the layout check takes, each the whole window as the room, a bar of the phone mock's 52 CSS pixels across its top. */
const SHAPES = [
  ["roomy", 1280, 800],
  ["phone portrait", 390, 844],
  ["phone landscape", 844, 390],
  ["small phone portrait", 375, 553],
  ["small phone landscape", 568, 320],
  ["smallest phone portrait", 320, 480],
] as const;

/** The bar across the top of the phone mock, in CSS pixels. */
const BAR = 52;

/** Nothing laid over the canvas's edges. */
const NO_BAR: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Returns the insets a room of a window leaves round a stage of the design's mock, its top left at a place. */
function aroundMock(
  window: readonly [number, number],
  [x, y]: readonly [number, number],
  side: number,
): Insets {
  return {
    top: y,
    left: x,
    right: window[0] - x - side,
    bottom: window[1] - y - side,
  };
}

/** The phone mock's stage, 330 CSS pixels a side at 30 across and 190 down in a window 390 by 844, as the design's layoutOf() lays it. */
function phoneMock(ratio: number, place: StagePlace) {
  return stageLayout(
    viewport(
      390,
      844,
      ratio,
      aroundMock([390, 844], [30, 190], MOCK_STAGES.phone),
    ),
    place,
  );
}

/** The wide mock's stage, 576 CSS pixels a side at 352 across and 76 down in a window 1280 by 800. */
function wideMock(ratio: number) {
  return stageLayout(
    viewport(
      1280,
      800,
      ratio,
      aroundMock([1280, 800], [352, 76], MOCK_STAGES.wide),
    ),
    "dressingRoom",
  );
}

describe("stageLayout", () => {
  describe.each(SHAPES)("as the layout check's %s", (_, width, height) => {
    it.each(RATIOS)(
      "puts the stage's side and edges on whole device pixels at a ratio of %f",
      (ratio) => {
        const { stage } = stageLayout(
          viewport(width, height, ratio, { ...NO_BAR, top: BAR }),
          "dressingRoom",
        );

        expect(
          [stage.x, stage.y, stage.width, stage.height].filter(
            (n) => !Number.isInteger(n),
          ),
        ).toEqual([]);
      },
    );

    it("fits a square inside the room below the bar", () => {
      const room = viewport(width, height, 2, { ...NO_BAR, top: BAR });

      const { stage } = stageLayout(room, "dressingRoom");

      expect([
        stage.x >= 0,
        stage.y >= BAR * 2,
        stage.x + stage.width <= room.width,
        stage.y + stage.height <= room.height,
      ]).toEqual([true, true, true, true]);
    });
  });

  it.each([
    // 1584 device pixels below a bar of 104: 402 spare above the square.
    [390, 844, 2, { x: 0, y: 506, width: 780, height: 780 }],
    // 1496 below the bar: 1064 spare across, 532 each side.
    [1280, 800, 2, { x: 532, y: 104, width: 1496, height: 1496 }],
    // 338 below the bar: 506 spare across.
    [844, 390, 1, { x: 253, y: 52, width: 338, height: 338 }],
    // 1503 below a bar of 156: 378 spare down.
    [375, 553, 3, { x: 0, y: 345, width: 1125, height: 1125 }],
  ])(
    "fits the largest square below the bar, centered, in a window %i by %i at a ratio of %i",
    (width, height, ratio, stage) => {
      const room = viewport(width, height, ratio, { ...NO_BAR, top: BAR });

      expect(stageLayout(room, "dressingRoom").stage).toEqual(stage);
    },
  );

  it("gives an odd pixel spare to the stage's right and its foot", () => {
    const { stage } = stageLayout(viewport(331, 400, 1), "dressingRoom");

    expect([stage.x, stage.y, stage.width]).toEqual([0, 34, 331]);
  });

  it("makes a unit of the design's the stage's side over the room's 400", () => {
    const layout = phoneMock(2, "dressingRoom");

    expect([layout.stage.width, layout.unit]).toEqual([660, 1.65]);
  });

  it("gives the pixel ratio it was laid out at", () => {
    expect(phoneMock(2.625, "dressingRoom").pixelRatio).toBe(2.625);
  });

  it("gives the stage in CSS pixels as the phone mock lays it", () => {
    expect(phoneMock(2, "dressingRoom").css).toEqual({
      x: 30,
      y: 190,
      width: 330,
      height: 330,
    });
  });

  it("takes the mocks' stages from the design's layoutOf()", () => {
    expect(SCREEN).toContain(
      `stage: { x: 30, y: 190, size: ${String(MOCK_STAGES.phone)} },`,
    );
    expect(SCREEN).toContain(
      `stage: { x: 352, y: 76, size: ${String(MOCK_STAGES.wide)} },`,
    );
  });

  describe("the fuzzball", () => {
    it("takes its places from the design's ON_STAGE and IN_ROOM", () => {
      expect(LOOK).toContain(
        `export const ON_STAGE = { scale: ${String(ON_STAGE.scale)}, ground: ${String(ON_STAGE.ground)}, standing: ${String(ON_STAGE.standing)}, seated: ${String(ON_STAGE.seated)} };`,
      );
      expect(LOOK).toContain(
        `export const IN_ROOM = { scale: ${String(IN_ROOM.scale)}, drop: ${String(IN_ROOM.drop)} };`,
      );
    });

    it("stands at 80% on the dressing room's stage, its middle 28 units below the stage's, as stageSvg() scales it about its ground", () => {
      const { fuzzball } = phoneMock(1, "dressingRoom");

      // 124 + 0.8 × (4 − 124) = 28.
      expect(fuzzball.standing).toEqual({ x: 0, y: 28, scale: 0.8 });
    });

    it("sits 12 units higher at 80% on a seat", () => {
      const { fuzzball } = phoneMock(1, "dressingRoom");

      // 124 + 0.8 × (−8 − 124) = 18.4.
      expect(fuzzball.seated.y).toBeCloseTo(18.4, 9);
    });

    it("stands at 42% in a room, dropped 38 units below the stage's ground", () => {
      const { fuzzball } = phoneMock(1, "room");

      // 124 + 38 + 0.42 × (4 − 124) = 111.6.
      expect(fuzzball.standing.scale).toBe(0.42);
      expect(fuzzball.standing.y).toBeCloseTo(111.6, 9);
    });

    it("sits higher at 42% on a seat in a room", () => {
      const { fuzzball } = phoneMock(1, "room");

      // 124 + 38 + 0.42 × (−8 − 124) = 106.56.
      expect(fuzzball.seated.y).toBeCloseTo(106.56, 9);
    });

    it("lands a tap on it in the box drawStage() gives it on the dressing room's stage", () => {
      const { fuzzballBox } = phoneMock(2, "dressingRoom");

      expect(DRAW_STAGE).toContain("x: cx - stage.size * 0.24,");
      expect(DRAW_STAGE).toContain("y: cy - stage.size * 0.14,");
      expect(DRAW_STAGE).toContain("w: stage.size * 0.48,");
      // The stage's middle is at 195 across and 355 down.
      expect(fuzzballBox.x).toBeCloseTo(195 - 330 * 0.24, 9);
      expect(fuzzballBox.y).toBeCloseTo(355 - 330 * 0.14, 9);
      expect(fuzzballBox.width).toBeCloseTo(330 * 0.48, 9);
      expect(fuzzballBox.height).toBeCloseTo(330 * 0.48, 9);
    });

    it("lands a tap on it in the smaller box drawStage() gives it in a room, on the floor", () => {
      const { fuzzballBox } = phoneMock(2, "room");

      expect(DRAW_STAGE).toContain("x: cx - stage.size * 0.15,");
      expect(DRAW_STAGE).toContain("y: cy + stage.size * 0.13,");
      expect(DRAW_STAGE).toContain("w: stage.size * 0.3,");
      expect(fuzzballBox.x).toBeCloseTo(195 - 330 * 0.15, 9);
      expect(fuzzballBox.y).toBeCloseTo(355 + 330 * 0.13, 9);
      expect(fuzzballBox.width).toBeCloseTo(330 * 0.3, 9);
    });
  });

  describe("the spots", () => {
    it("boxes each on the dressing room's stage too, as a room stood in as a backdrop answers there", () => {
      expect(phoneMock(1, "dressingRoom").spots).toEqual(
        phoneMock(1, "room").spots,
      );
    });

    it.each(keysOf(SPOT_BOXES))(
      "boxes the %s in a room as the room plan does, scaled to the stage about its middle",
      (spot) => {
        const k = MOCK_STAGES.phone / 400;
        const box = SPOT_BOXES[spot];

        const shown = phoneMock(2, "room").spots[spot];

        expect(shown.x).toBeCloseTo(195 + box.x * k, 9);
        expect(shown.y).toBeCloseTo(355 + box.y * k, 9);
        expect(shown.width).toBeCloseTo(box.width * k, 9);
        expect(shown.height).toBeCloseTo(box.height * k, 9);
      },
    );
  });

  describe("the corner buttons", () => {
    it("takes their radii, gap and hit box from the design's drawStage()", () => {
      expect(DRAW_STAGE).toContain(
        'const r = room.shape === "wide" ? 24 : 20;',
      );
      expect(DRAW_STAGE).toContain("const inset = r + 12;");
      expect(DRAW_STAGE).toContain("w: 44,");
    });

    it.each(MOCK_RATIOS)(
      "sets them as the phone mock does, 20 across, 32 in from the stage's edges, House in the fourth corner, at a ratio of %f",
      (ratio) => {
        const { corners } = phoneMock(ratio, "dressingRoom");

        expect(corners).toEqual({
          undo: button(62, 222, 20),
          surprise: button(328, 222, 20),
          restart: button(62, 488, 20),
          house: button(328, 488, 20),
        });
      },
    );

    it.each(MOCK_RATIOS)(
      "sets them as the wide mock does, 24 across, 36 in from the stage's edges, a tap landing on all 48 of each, House in the fourth corner, at a ratio of %f",
      (ratio) => {
        const { corners } = wideMock(ratio);

        expect(corners).toEqual({
          undo: button(388, 112, 24),
          surprise: button(892, 112, 24),
          restart: button(388, 616, 24),
          house: button(892, 616, 24),
        });
      },
    );

    it("draws them at the wide mock's radius on a stage nearer its side than the phone's", () => {
      const { corners } = stageLayout(viewport(453, 453, 1), "dressingRoom");

      expect(corners.undo.radius).toBe(24);
    });

    it("draws them at the phone mock's radius on a stage nearer its side", () => {
      const { corners } = stageLayout(viewport(452, 452, 1), "dressingRoom");

      expect(corners.undo.radius).toBe(20);
    });

    it.each(RATIOS)(
      "puts their middles on whole device pixels at a ratio of %f",
      (ratio) => {
        const { corners } = stageLayout(
          viewport(397, 601, ratio, { ...NO_BAR, top: 51.3 }),
          "dressingRoom",
        );

        expect(
          Object.values(corners)
            .flatMap(({ x, y }) => [x * ratio, y * ratio])
            .filter((n) => Math.abs(n - Math.round(n)) > 1e-9),
        ).toEqual([]);
      },
    );
  });

  describe("the stage's corners", () => {
    it("round 30 units on a stage no larger than a unit to 1.11 CSS pixels, as drawStage() rounds them", () => {
      expect(DRAW_STAGE).toContain("corner: 30 / Math.max(1, k * 0.9),");
      expect(phoneMock(2, "dressingRoom").rounding).toBe(30);
    });

    it("round fewer units on a larger stage, so its corners round a little more in pixels", () => {
      // A unit is 1.44 CSS pixels on the wide mock's stage.
      expect(wideMock(1).rounding).toBeCloseTo(30 / (1.44 * 0.9), 9);
    });

    it("round as many CSS pixels as their units come to on the stage", () => {
      const { rounding, roundingCss } = wideMock(1);

      expect(roundingCss).toBeCloseTo(rounding * 1.44, 9);
    });
  });
});

describe("fuzzballGround", () => {
  it.each([
    ["dressingRoom", { scale: 0.8, drop: 0 }],
    ["room", { scale: 0.42, drop: 38 }],
  ] as const)(
    "sets the fuzzball on the %s's stage as the design's stageSvg() does",
    (place: StagePlace, ground) => {
      expect(fuzzballGround(place)).toEqual(ground);
    },
  );
});

describe("fuzzballPoint", () => {
  /** The design's toDoll(), for the phone mock's stage. */
  function toDoll(
    px: number,
    py: number,
    seated: boolean,
  ): readonly [number, number] {
    const k = MOCK_STAGES.phone / 400;
    const off = seated ? ON_STAGE.seated : ON_STAGE.standing;
    const x = (px - 30 - MOCK_STAGES.phone / 2) / k;
    const y = (py - 190 - MOCK_STAGES.phone / 2) / k;
    return [
      x / ON_STAGE.scale,
      (y - ON_STAGE.ground) / ON_STAGE.scale + ON_STAGE.ground - off,
    ];
  }

  it("turns the phone mock's first tile into the fuzzball's units as the design's toDoll() does", () => {
    const [x, y] = fuzzballPoint(phoneMock(2, "dressingRoom"), 57, 678, false);
    const [dollX, dollY] = toDoll(57, 678, false);

    expect(x).toBeCloseTo(dollX, 9);
    expect(y).toBeCloseTo(dollY, 9);
  });

  it("turns a place into the units of a fuzzball on its seat, which stands higher", () => {
    const [x, y] = fuzzballPoint(phoneMock(1, "dressingRoom"), 301, 770, true);
    const [dollX, dollY] = toDoll(301, 770, true);

    expect(x).toBeCloseTo(dollX, 9);
    expect(y).toBeCloseTo(dollY, 9);
  });

  it("takes the fuzzball's middle to its own middle", () => {
    const layout = phoneMock(2, "room");
    const { standing } = layout.fuzzball;
    const k = MOCK_STAGES.phone / 400;

    const [x, y] = fuzzballPoint(layout, 195, 355 + standing.y * k, false);

    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(0, 9);
  });
});

describe("fuzzballCssPoint", () => {
  it.each([false, true])(
    "turns a point in the fuzzball's units back to where fuzzballPoint() found it, seated: %s",
    (seated) => {
      const layout = phoneMock(2, "dressingRoom");
      const found = fuzzballPoint(layout, 301, 770, seated);

      const [x, y] = fuzzballCssPoint(layout, found, seated);

      expect(x).toBeCloseTo(301, 9);
      expect(y).toBeCloseTo(770, 9);
    },
  );
});

/** Returns a corner button with its middle at a place, drawn at a radius, a tap landing 22 CSS pixels round its middle, or as far as its radius where it is drawn larger. */
function button(x: number, y: number, radius: number) {
  const side = Math.max(44, radius * 2);
  return {
    x,
    y,
    radius,
    box: { x: x - side / 2, y: y - side / 2, width: side, height: side },
  };
}

describe("placeOf", () => {
  it("shows a look on its backdrop in the dressing room", () => {
    expect(
      placeOf({
        kind: "look",
        look: BARE,
        house: recordOf(ROOM_IDS, () => PLAIN),
      }),
    ).toBe("dressingRoom");
  });

  it("shows a room being decorated as a room", () => {
    expect(
      placeOf({ kind: "room", room: "parlor", decor: PLAIN, look: BARE }),
    ).toBe("room");
  });
});
