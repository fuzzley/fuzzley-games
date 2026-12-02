import { imagesShown } from "../testing/images_shown";
import type { ShortLook } from "../testing/looks";
import { type ShortDecor, answerOf, decorOf } from "../testing/rooms";
import {
  PLAIN_HOUSE,
  lookOn,
  momentFrom,
  roomOn,
  startStage,
} from "../testing/scene_shell";
import { tapIn } from "../testing/taps";
import { FEEL } from "../view/moment/feel";
import type { Moment } from "../view/moment/moment";
import { momentOf } from "../view/moment/moment_of";
import { MOCK_STAGES } from "../view/stage/stage_layout";
import { TEXTURE_BUDGET } from "./textures";

/** The wide window's mock at a pixel ratio of 3, the most the budget is held at. */
const WIDE_AT_3 = {
  width: MOCK_STAGES.wide,
  height: MOCK_STAGES.wide,
  pixelRatio: 3,
};

/** A look wearing something in every slot, a cape and a seat among them, 8 clingers of 8 kinds, its fur Frizzy and patterned. */
const DRESSED: ShortLook = {
  hat: "topHat",
  glasses: "goggles",
  neck: "cape",
  face: "mustache",
  seat: "cushion",
  clingers: [
    "daisy",
    "leaf",
    "ladybug",
    "star",
    "moon",
    "bow",
    "button",
    "shell",
  ],
  charge: 3,
  pattern: "dipped",
};

/** Returns how many textures a stage holds, and how many device pixels they hold in all. */
async function heldBy(
  setUp: Parameters<typeof startStage>[0],
): Promise<readonly [count: number, pixels: number]> {
  const { scene } = await startStage(setUp, WIDE_AT_3);
  return [scene.partTextures.count, scene.partTextures.pixels];
}

/** A look wearing everything, on its backdrop, a second cape flying in over it. */
const FLOWN: Moment = {
  ...momentFrom({ kind: "hop" }, DRESSED, DRESSED),
  untilMs: 600,
  flying: [
    {
      thing: { id: "cape", dye: "gold" },
      fromMs: 0,
      untilMs: 500,
      keys: {},
    },
  ],
};

/** A room with a thing in every spot, its two lamps lit and a starry mirror on its wall. */
const FILLED: ShortDecor = {
  walls: "stripes",
  floor: "boards",
  window: "roundWindow",
  hanging: "mirror",
  above: { id: "pendant", lit: true },
  rug: "roundRug",
  big: "sofa",
  corner: { id: "floorLamp", lit: true },
};

/** The mirror in that room answering a tap, its stars popping. */
const STARS: Moment = momentOf(
  {
    kind: "answer",
    room: "parlor",
    spot: "hanging",
    thing: "mirror",
    answer: answerOf("mirror"),
    lit: undefined,
  },
  tapIn(FILLED, FILLED, DRESSED),
  FEEL,
  "full",
);

describe("the stage's textures", () => {
  it.each([
    ["a look wearing everything on its backdrop", lookOn(DRESSED), null],
    [
      "a look wearing everything on its backdrop as another cape flies in",
      lookOn(DRESSED),
      FLOWN,
    ],
    [
      "a look wearing everything in a room with every spot filled",
      roomOn(
        "parlor",
        {
          walls: "stripes",
          floor: "boards",
          window: "roundWindow",
          hanging: "tapestry",
          above: "pendant",
          rug: "roundRug",
          big: "sofa",
          corner: "plant",
        },
        DRESSED,
      ),
      null,
    ],
    [
      "a look wearing everything before a room of the house with every spot filled, its lamps lit",
      lookOn(
        { ...DRESSED, backdrop: "room:parlor" },
        { ...PLAIN_HOUSE, parlor: decorOf(FILLED) },
      ),
      null,
    ],
  ])(
    "keep to the budget at the wide mock at 3 device pixels a CSS pixel, for %s",
    async (_, shown, playing) => {
      const [count, pixels] = await heldBy((shell) => {
        shell.shown = shown;
        shell.playing = playing;
      });

      expect([count, pixels]).toEqual([
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.count),
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.pixels),
      ]);
    },
  );

  it("keep to the budget at the wide mock at 3 device pixels a CSS pixel, for a look wearing everything in a room with every spot filled, its lamps lit, as a starry thing's stars pop", async () => {
    const { scene, run } = await startStage((shell) => {
      shell.shown = roomOn("parlor", FILLED, DRESSED);
      shell.playing = STARS;
    }, WIDE_AT_3);

    run.advance(FEEL.starsGapMs * 3 + 16);

    const { count, pixels } = scene.partTextures;
    expect([
      imagesShown(scene.layers.roomEffects).length > 0,
      count,
      pixels,
    ]).toEqual([
      true,
      expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.count),
      expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.pixels),
    ]);
  });
});
