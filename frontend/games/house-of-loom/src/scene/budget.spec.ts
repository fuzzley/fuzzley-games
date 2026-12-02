import type { ShortLook } from "../testing/looks";
import { lookOn, momentFrom, roomOn, startStage } from "../testing/scene_shell";
import type { Moment } from "../view/moment/moment";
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
});
