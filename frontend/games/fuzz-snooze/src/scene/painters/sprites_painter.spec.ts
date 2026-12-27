import type { Drawn } from "../../view/board/drawn";
import { type SpriteDraw, createFrame } from "../../view/board/frame";
import { runArtScene } from "../testing/art_scene";
import { SpritesPainter } from "./sprites_painter";

/** Returns a painter of 2 images at first in a scene of its own, till the test finishes. */
async function barePainter(): Promise<SpritesPainter> {
  const { scene, layer } = await runArtScene();
  return new SpritesPainter(scene, layer, 2);
}

/** Returns a frame's list of sprites, each a spark at rest where nothing else is said of it. */
function spritesOf(
  ...sprites: readonly Partial<SpriteDraw>[]
): Drawn<SpriteDraw> {
  const { sparks } = createFrame();
  for (const sprite of sprites) Object.assign(sparks.add(), sprite);
  return sparks;
}

describe("SpritesPainter", () => {
  it("shows a sprite in its frame, where it is, stretched, turned and faded as the frame has it", async () => {
    const painter = await barePainter();

    painter.draw(
      spritesOf({
        frame: "tuft-deep",
        x: 30,
        y: 40,
        scaleX: 0.5,
        scaleY: 0.75,
        turn: 1,
        alpha: 0.25,
      }),
      1,
    );

    const [image] = painter.images;
    expect({
      frame: image?.frame.name,
      at: [image?.x, image?.y],
      scale: [image?.scaleX, image?.scaleY],
      turn: image?.rotation,
      alpha: image?.alpha,
      shown: image?.visible,
    }).toEqual({
      frame: "tuft-deep",
      at: [30, 40],
      scale: [0.5, 0.75],
      turn: 1,
      alpha: 0.25,
      shown: true,
    });
  });

  it("draws the art so many times the size it was baked at", async () => {
    const painter = await barePainter();

    painter.draw(spritesOf({ scaleX: 0.5, scaleY: 0.75 }), 2);

    const [image] = painter.images;
    expect([image?.scaleX, image?.scaleY]).toEqual([1, 1.5]);
  });

  it("shows another sprite in its own frame where one of the last frame's was", async () => {
    const painter = await barePainter();
    painter.draw(spritesOf({ frame: "ring" }), 1);

    painter.draw(spritesOf({ frame: "pop" }), 1);

    expect(painter.images[0]?.frame.name).toBe("pop");
  });

  it("hides the sprites a frame no longer draws", async () => {
    const painter = await barePainter();
    painter.draw(spritesOf({}, {}), 1);

    painter.draw(spritesOf({}), 1);

    expect(painter.images.map(({ visible }) => visible)).toEqual([true, false]);
  });

  it("makes more for a frame that draws more than it holds", async () => {
    const painter = await barePainter();

    painter.draw(spritesOf({}, {}, {}), 1);

    expect(painter.images.map(({ visible }) => visible)).toEqual([
      true,
      true,
      true,
    ]);
  });
});
