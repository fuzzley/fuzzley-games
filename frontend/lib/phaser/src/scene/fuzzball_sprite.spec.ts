import type { GameObjects } from "phaser";
import type { HostedScene } from "../host";
import { type SceneRun, runBareScene } from "../testing";
import { FuzzballSprite, type FuzzballSpritePose } from "./fuzzball_sprite";
import { bakeAtlas } from "./textures/bake_atlas";

let run: SceneRun<HostedScene> | null = null;

/** Describes a fuzzball's sprite in a scene of its own, and the layer it was made in. */
interface Bare {
  readonly sprite: FuzzballSprite;
  readonly layer: GameObjects.Layer;
}

/** Returns a fuzzball's sprite in a scene of its own, not yet painted, in the frames "body" and "eyes" of an atlas. */
async function bareSprite(): Promise<Bare> {
  run = await runBareScene();
  const { scene } = run;
  bakeAtlas(
    scene,
    "atlas",
    ["body", "body-puffed", "eyes", "eyes-shut"].map((name) => ({
      name,
      width: 10,
      height: 10,
      draw: vi.fn(),
    })),
  );
  const layer = scene.add.layer();
  const frames = { body: "body", eyes: "eyes" };
  return { sprite: new FuzzballSprite(scene, layer, "atlas", frames), layer };
}

/** Returns a pose at rest, in the middle of a canvas 400 pixels square, as a spec changes it. */
function poseOf(changes: Partial<FuzzballSpritePose> = {}): FuzzballSpritePose {
  return {
    body: "body",
    eyes: "eyes",
    x: 200,
    y: 200,
    scaleX: 1,
    scaleY: 1,
    turn: 0,
    alpha: 1,
    depth: 3,
    lookX: 0,
    lookY: 0,
    ...changes,
  };
}

afterEach(() => {
  run?.destroy();
  run = null;
});

describe("FuzzballSprite", () => {
  it("shows nothing until it is painted", async () => {
    const { sprite } = await bareSprite();

    expect([sprite.body.visible, sprite.eyes.visible]).toEqual([false, false]);
  });

  it("draws in the layer it was made in, its body under its eyes", async () => {
    const { sprite, layer } = await bareSprite();

    expect(layer.list).toEqual([sprite.body, sprite.eyes]);
  });

  it("shows the body and the eyes in their pose's frames", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ body: "body-puffed", eyes: "eyes-shut" }));

    expect(
      [sprite.body, sprite.eyes].map(({ frame, visible }) => ({
        frame: frame.name,
        visible,
      })),
    ).toEqual([
      { frame: "body-puffed", visible: true },
      { frame: "eyes-shut", visible: true },
    ]);
  });

  it("puts the body where its pose has it, and the eyes off it by its look", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ x: 30, y: 40, lookX: 3, lookY: -2 }));

    expect({
      body: [sprite.body.x, sprite.body.y],
      eyes: [sprite.eyes.x, sprite.eyes.y],
    }).toEqual({ body: [30, 40], eyes: [33, 38] });
  });

  it("draws the eyes just over the body, at twice the fuzzball's depth", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ depth: 3 }));

    expect([sprite.body.depth, sprite.eyes.depth]).toEqual([6, 7]);
  });

  it("stretches the body and its eyes' place off its middle on each axis together", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ lookX: 4, lookY: 6, scaleX: 1.5, scaleY: 0.5 }));

    expect({
      body: [sprite.body.scaleX, sprite.body.scaleY],
      eyes: [
        sprite.eyes.scaleX,
        sprite.eyes.scaleY,
        sprite.eyes.x,
        sprite.eyes.y,
      ],
    }).toEqual({ body: [1.5, 0.5], eyes: [1.5, 0.5, 206, 203] });
  });

  it("turns the body and its eyes' place about its middle together", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ lookX: 10, lookY: 4, turn: Math.PI / 2 }));

    expect({
      turns: [sprite.body.rotation, sprite.eyes.rotation],
      eyes: [Math.round(sprite.eyes.x), Math.round(sprite.eyes.y)],
    }).toEqual({ turns: [Math.PI / 2, Math.PI / 2], eyes: [196, 210] });
  });

  it("stretches the eyes' place along the body's own axes, then turns it", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(
      poseOf({
        lookX: 10,
        lookY: 4,
        scaleX: 1.5,
        scaleY: 0.5,
        turn: Math.PI / 2,
      }),
    );

    expect([Math.round(sprite.eyes.x), Math.round(sprite.eyes.y)]).toEqual([
      198, 215,
    ]);
  });

  it("has its layer sort nothing again while its depth stays", async () => {
    const { sprite, layer } = await bareSprite();
    sprite.paint(poseOf({ depth: 3 }));
    layer.sortChildrenFlag = false;

    sprite.paint(poseOf({ depth: 3, x: 50 }));

    expect(layer.sortChildrenFlag).toBe(false);
  });

  it("fades the body and its eyes together", async () => {
    const { sprite } = await bareSprite();

    sprite.paint(poseOf({ alpha: 0.25 }));

    expect([sprite.body.alpha, sprite.eyes.alpha]).toEqual([0.25, 0.25]);
  });

  it("hides the body and its eyes", async () => {
    const { sprite } = await bareSprite();
    sprite.paint(poseOf());

    sprite.hide();

    expect([sprite.body.visible, sprite.eyes.visible]).toEqual([false, false]);
  });
});
