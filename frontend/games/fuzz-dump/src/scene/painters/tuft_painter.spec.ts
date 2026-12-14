import { BakedAtlas } from "@fz/phaser/scene";
import { runBareScene } from "@fz/phaser/testing";
import { LIGHT, startBoard } from "../../testing/scene_shell";
import type { EffectDraw } from "../../view/board/frame";
import { PINNED_FEEL } from "../../view/timeline/feel";
import { BOARD_ATLAS } from "../atlas";
import { TuftPainter } from "./tuft_painter";

/** Returns a tuft painter in a scene of its own, the atlas baked, till the test finishes. */
async function barePainter(): Promise<TuftPainter> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const { scene } = run;
  new BakedAtlas(scene, BOARD_ATLAS, LIGHT, { unit: 40, pixelRatio: 1 });
  return new TuftPainter(scene, scene.add.layer());
}

/** A red tuft at rest in the middle of the canvas, as a spec changes it. */
function tuftOf(
  changes: Partial<Extract<EffectDraw, { what: "tuft" }>> = {},
): EffectDraw {
  return {
    what: "tuft",
    at: { x: 200, y: 200 },
    kind: "red",
    turn: 0,
    scale: 1,
    alpha: 1,
    ...changes,
  };
}

describe("TuftPainter", () => {
  it("shows a tuft in its kind's frame, where it flies, turned, scaled and faded as the frame has it", async () => {
    const painter = await barePainter();

    painter.draw([
      tuftOf({
        at: { x: 30, y: 40 },
        kind: "amber",
        turn: 1,
        scale: 0.5,
        alpha: 0.25,
      }),
    ]);

    const [tuft] = painter.tufts;
    expect({
      frame: tuft?.frame.name,
      at: [tuft?.x, tuft?.y],
      turn: tuft?.rotation,
      scale: [tuft?.scaleX, tuft?.scaleY],
      alpha: tuft?.alpha,
    }).toEqual({
      frame: "tuft-amber",
      at: [30, 40],
      turn: 1,
      scale: [0.5, 0.5],
      alpha: 0.25,
    });
  });

  it("shows a tuft of another kind in its frame where one of the last kind flew", async () => {
    const painter = await barePainter();
    painter.draw([tuftOf({ kind: "amber" })]);

    painter.draw([tuftOf({ kind: "red" })]);

    expect(painter.tufts[0]?.frame.name).toBe("tuft-red");
  });

  it("hides the tufts a frame no longer draws", async () => {
    const painter = await barePainter();
    painter.draw([tuftOf(), tuftOf(), tuftOf()]);

    painter.draw([tuftOf()]);

    expect(painter.tufts.filter(({ visible }) => visible)).toHaveLength(1);
  });

  it("makes more tufts for a frame that throws more than fly at most", async () => {
    const painter = await barePainter();

    painter.draw(
      Array.from({ length: PINNED_FEEL.mostTufts + 2 }, () => tuftOf()),
    );

    expect(painter.tufts.filter(({ visible }) => visible)).toHaveLength(
      PINNED_FEEL.mostTufts + 2,
    );
  });

  it("draws the tufts a long drop throws, where the frame has them", async () => {
    const { shell, run, scene } = await startBoard();

    shell.command({ type: "drop" });
    run.advance(16);

    const tufts = scene.frame.effects.flatMap((effect) =>
      effect.what === "tuft" ? [[effect.at.x, effect.at.y]] : [],
    );
    expect({
      shown: scene.tufts.tufts
        .filter(({ visible }) => visible)
        .map(({ x, y }) => [x, y]),
      thrown: tufts.length > 0,
    }).toEqual({ shown: tufts, thrown: true });
  });
});
