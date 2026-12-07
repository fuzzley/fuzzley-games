import { circle, rect } from "../../shapes";
import { canvasTexture, runBareScene, watchUploads } from "../../testing";
import { bakeTexture } from "./bake_texture";
import { paintTexture } from "./paint_canvas";

describe("paintTexture", () => {
  /** A square of a color, the whole of the picture painted. */
  const SQUARE = [
    rect({ x: 0, y: 0, width: 24, height: 16 }, { color: 0x112233 }),
  ];

  it("paints the commands into a canvas texture of the size", async () => {
    const run = await runBareScene();

    paintTexture(run.scene, "wash", 24, 16, SQUARE);

    const texture = canvasTexture(run.scene, "wash");
    expect({
      size: [texture.width, texture.height],
      fill: texture.getContext().fillStyle,
    }).toEqual({ size: [24, 16], fill: "rgba(17,34,51,1)" });
    run.destroy();
  });

  it("paints over the texture already there, and uploads it once", async () => {
    const run = await runBareScene();
    paintTexture(run.scene, "wash", 24, 16, SQUARE);
    const first = canvasTexture(run.scene, "wash");
    const uploads: HTMLCanvasElement[] = [];
    watchUploads(run.scene, (canvas) => uploads.push(canvas));

    paintTexture(run.scene, "wash", 24, 16, SQUARE);

    expect({
      same: canvasTexture(run.scene, "wash") === first,
      uploads,
    }).toEqual({ same: true, uploads: [first.canvas] });
    run.destroy();
  });

  it("paints the texture again with what it was last painted with once a lost context is restored", async () => {
    const run = await runBareScene();
    paintTexture(run.scene, "wash", 24, 16, SQUARE);
    paintTexture(run.scene, "wash", 24, 16, [
      circle({ x: 4, y: 4 }, 2, { color: 0x445566 }),
    ]);
    const context = canvasTexture(run.scene, "wash").getContext();
    context.fillStyle = "none";
    await run.loseContext();

    await run.restoreContext();

    expect(context.fillStyle).toBe("rgba(68,85,102,1)");
    run.destroy();
  });

  it("paints a key baked before with its commands alone once a lost context is restored", async () => {
    const run = await runBareScene();
    let bakes = 0;
    bakeTexture(run.scene, "wash", 24, 16, (graphics) => {
      bakes++;
      graphics.fillStyle(0x778899).fillRect(0, 0, 24, 16);
    });
    paintTexture(run.scene, "wash", 24, 16, SQUARE);
    const context = canvasTexture(run.scene, "wash").getContext();
    context.fillStyle = "none";
    await run.loseContext();

    await run.restoreContext();

    expect({ bakes, fill: context.fillStyle }).toEqual({
      bakes: 1,
      fill: "rgba(17,34,51,1)",
    });
    run.destroy();
  });
});
