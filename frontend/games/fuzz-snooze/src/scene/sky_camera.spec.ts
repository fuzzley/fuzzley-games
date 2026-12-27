import { runBareScene } from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import type { Cameras } from "phaser";
import { layoutOf } from "../view/board/layout";
import { SkyCamera } from "./sky_camera";

/** A phone's canvas, and the sky as it lies on it. */
const CANVAS = viewport(390, 780);
const LAYOUT = layoutOf(CANVAS);

/** Where on the canvas the top of the sky's edge is. */
const EDGE_TOP = LAYOUT.y - LAYOUT.frame;

/** Describes the camera of a scene, and the sky it shows. */
interface Shown {
  readonly sky: SkyCamera;
  readonly camera: Cameras.Scene2D.Camera;
}

/** Shows that sky by the camera of a scene of its own, till the test finishes. */
async function shownSky(): Promise<Shown> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const camera = run.scene.cameras.main;
  const sky = new SkyCamera(camera);
  sky.fit(LAYOUT, CANVAS);
  return { sky, camera };
}

/** Returns the part of the canvas a camera draws on, and which place of its scene it draws at the top left of that. */
function viewOf(camera: Cameras.Scene2D.Camera): Record<string, number> {
  const { x, y, width, height, scrollX, scrollY } = camera;
  return { x, y, width, height, scrollX, scrollY };
}

describe("SkyCamera", () => {
  it("draws each thing where it lies on the canvas, on all of it but what is above the sky's edge", async () => {
    const { camera } = await shownSky();

    expect(viewOf(camera)).toEqual({
      x: 0,
      y: EDGE_TOP,
      width: CANVAS.width,
      height: CANVAS.height - EDGE_TOP,
      scrollX: 0,
      scrollY: EDGE_TOP,
    });
  });

  it("shakes all it shows, and what cuts it off with it", async () => {
    const { sky, camera } = await shownSky();
    const still = viewOf(camera);

    sky.shake({ x: 4, y: -2 });

    expect(viewOf(camera)).toEqual({ ...still, x: -4, y: EDGE_TOP + 2 });
  });

  it("holds still again once the shake is over", async () => {
    const { sky, camera } = await shownSky();
    const still = viewOf(camera);
    sky.shake({ x: 4, y: -2 });

    sky.shake({ x: 0, y: 0 });

    expect(viewOf(camera)).toEqual(still);
  });
});
