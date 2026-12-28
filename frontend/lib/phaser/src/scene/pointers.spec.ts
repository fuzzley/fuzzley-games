import type { HostedScene } from "../host";
import { type SceneRun, runBareScene } from "../testing";
import { followFingers } from "./pointers";

describe("followFingers", () => {
  let run: SceneRun<HostedScene>;

  beforeEach(async () => {
    run = await runBareScene();
  });

  afterEach(() => {
    run.destroy();
  });

  it("has the game follow as many fingers as asked for", () => {
    followFingers(run.scene, 3);

    expect(run.game.input.pointersTotal).toBe(3);
  });

  it("adds no pointer once the game follows as many", () => {
    followFingers(run.scene, 3);

    followFingers(run.scene, 3);

    expect(run.game.input.pointersTotal).toBe(3);
  });
});
