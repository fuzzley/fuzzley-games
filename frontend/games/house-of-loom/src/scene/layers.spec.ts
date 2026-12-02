import { lookOn, momentFrom, playTo, startStage } from "../testing/scene_shell";
import {
  type PartPose,
  bodyPose,
  dollPose,
  poseRecord,
  stagePose,
} from "../view/stage/poses";
import { STAGE_LAYERS, type StageLayer } from "../view/stage/stage_layers";
import type { Stage } from "../testing/scene_shell";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** Returns where a layer of a stage lies, as a pose. */
function layerPose(stage: Stage, layer: StageLayer): PartPose {
  const { x, y, angle, scaleX, scaleY, alpha } = stage.scene.layers[layer];
  return { x, y, turn: angle, scaleX, scaleY, alpha };
}

describe("the stage's layers", () => {
  it("are made back to front in the view's order", async () => {
    const { scene } = await startStage();

    const depths = STAGE_LAYERS.map((layer) =>
      scene.children.getIndex(scene.layers[layer]),
    );

    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it("lay the backdrop about the stage's middle, at its unit", async () => {
    const stage = await startStage();

    expect(layerPose(stage, "behind")).toEqual(
      stagePose(stage.shell.view().layout, poseRecord()),
    );
  });

  it("lay the shadow where the fuzzball stands, however its body hops", async () => {
    const stage = await startStage();

    playTo(stage, HOP, 144);

    expect(layerPose(stage, "shadow")).toEqual(
      dollPose(stage.shell.view().layout, false, poseRecord()),
    );
  });

  it("lay the fuzzball where it sits, on a seat", async () => {
    const stage = await startStage((shell) => {
      shell.shown = lookOn({ seat: "cushion" });
    });

    expect(layerPose(stage, "seat")).toEqual(
      dollPose(stage.shell.view().layout, true, poseRecord()),
    );
  });

  it("lay the body's parts where the frame moves the body", async () => {
    const stage = await startStage();

    playTo(stage, HOP, 144);

    expect(layerPose(stage, "hat")).toEqual(
      bodyPose(
        stage.shell.view().layout,
        false,
        stage.scene.frame.body,
        poseRecord(),
      ),
    );
  });

  it("lay a thing in the air where the fuzzball stands", async () => {
    const stage = await startStage();

    expect(layerPose(stage, "flying")).toEqual(
      dollPose(stage.shell.view().layout, false, poseRecord()),
    );
  });
});
