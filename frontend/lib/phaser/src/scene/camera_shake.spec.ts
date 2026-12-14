import type { Cameras } from "phaser";
import { runBareScene } from "../testing";
import {
  CAMERA_SCROLL,
  CAMERA_VIEWPORT,
  type CameraPart,
  CameraShake,
} from "./camera_shake";

/** Where a camera's viewport lies on the canvas, and where in the world it looks. */
interface CameraPlace {
  readonly x: number;
  readonly y: number;
  readonly scrollX: number;
  readonly scrollY: number;
}

/** Returns a scene's main camera, in a scene running till the test finishes. */
async function mainCamera(): Promise<Cameras.Scene2D.Camera> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  return run.scene.cameras.main;
}

/** Returns a scene's main camera and a shake of a part of it, in a scene running till the test finishes. */
async function shaken(part: CameraPart): Promise<{
  readonly camera: Cameras.Scene2D.Camera;
  readonly shake: CameraShake;
}> {
  const camera = await mainCamera();
  return { camera, shake: new CameraShake(camera, part) };
}

/** Returns where a camera's viewport lies on the canvas, and where in the world it looks. */
function placeOf({ x, y, scrollX, scrollY }: CameraPlace): CameraPlace {
  return { x, y, scrollX, scrollY };
}

describe("CameraShake", () => {
  it("scrolls the camera against a shift, by the whole device pixels nearest, its viewport still", async () => {
    const { camera, shake } = await shaken(CAMERA_SCROLL);

    shake.shake({ x: 2.4, y: -3.6 });

    expect(placeOf(camera)).toEqual({ x: 0, y: 0, scrollX: -2, scrollY: 4 });
  });

  it("moves the viewport against a shift from where it rests, by the whole device pixels nearest, the world it looks at still", async () => {
    const { camera, shake } = await shaken(CAMERA_VIEWPORT);
    shake.rest(30, 40);

    shake.shake({ x: 2.4, y: -3.6 });

    expect(placeOf(camera)).toEqual({ x: 28, y: 44, scrollX: 0, scrollY: 0 });
  });

  it.each<[string, CameraPart, (camera: Cameras.Scene2D.Camera) => number[]]>([
    ["scroll", CAMERA_SCROLL, ({ scrollX, scrollY }) => [scrollX, scrollY]],
    ["viewport", CAMERA_VIEWPORT, ({ x, y }) => [x, y]],
  ])(
    "rests the camera's %s where it stands as the shake is made",
    async (_, part, placed) => {
      const camera = await mainCamera();
      part.put(camera, 30, 40);
      const shake = new CameraShake(camera, part);

      shake.shake({ x: 1, y: 1 });

      expect(placed(camera)).toEqual([29, 39]);
    },
  );

  it("scrolls the camera from where its scroll is told it rests", async () => {
    const { camera, shake } = await shaken(CAMERA_SCROLL);
    shake.rest(30, 40);

    shake.shake({ x: 1, y: 1 });

    expect([camera.scrollX, camera.scrollY]).toEqual([29, 39]);
  });

  it("puts the part where it is told it rests", async () => {
    const { camera, shake } = await shaken(CAMERA_VIEWPORT);

    shake.rest(30, 40);

    expect([camera.x, camera.y]).toEqual([30, 40]);
  });

  it("puts the part back at rest at a shift of none", async () => {
    const { camera, shake } = await shaken(CAMERA_VIEWPORT);
    shake.rest(30, 40);
    shake.shake({ x: 3, y: -2 });

    shake.shake({ x: 0, y: 0 });

    expect([camera.x, camera.y]).toEqual([30, 40]);
  });

  it("leaves the camera as it is where a shift moves the part by no whole pixel more", async () => {
    const { camera, shake } = await shaken(CAMERA_SCROLL);
    shake.shake({ x: 2.4, y: 0 });
    camera.setScroll(9, 9);

    shake.shake({ x: 2.2, y: 0.3 });

    expect([camera.scrollX, camera.scrollY]).toEqual([9, 9]);
  });
});
