import { RADIUS } from "@fz/brick-wall/rules/field";
import { bakedScaleOf } from "@fz/brick-wall/scene/atlas";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import { FRAMES, FURS } from "../../view/art/frames";
import { eyesAt } from "../../view/art/fuzzball_art";
import {
  ballAt,
  metricsAt,
  placeAmong,
  startBoard,
} from "../testing/scene_harness";

describe("BallPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws the fuzzball waiting at its middle, scaled as the field is laid out, its fur as it grew", async () => {
    const { scene } = await startBoard((each) => {
      each.show({ ball: ballAt(2) });
    });
    const metrics = metricsAt();
    const at = toCanvas(metrics, 2, RADIUS);

    expect({
      frame: scene.balls.body.frame.name,
      x: scene.balls.body.x,
      y: scene.balls.body.y,
      scale: scene.balls.body.scale,
    }).toEqual({
      frame: FRAMES.fuzzball(0),
      x: at.x,
      y: at.y,
      scale: metrics.unit / bakedScaleOf(metrics).unit,
    });
  });

  it.each(FURS)("draws its fur lifted as the view has it, %i", async (fur) => {
    const { scene, shell, run } = await startBoard();

    shell.show({ ball: ballAt(3, { y: 4, dx: 1, dy: 1, fur }) });
    run.advance(16);

    expect(scene.balls.body.frame.name).toBe(FRAMES.fuzzball(fur));
  });

  it("draws a hot shot red-hot under its crown of flame", async () => {
    const { scene } = await startBoard((each) => {
      each.show({ ball: ballAt(2, { hot: true }) });
    });

    expect(scene.balls.body.frame.name).toBe(FRAMES.hotShot);
  });

  it("draws its eyes over it, looking the way it flies", async () => {
    const { scene, shell, run } = await startBoard();
    const ball = ballAt(3, { y: 4, dx: -1, dy: 2 });

    shell.show({ ball });
    run.advance(16);

    const place = eyesAt(ball, { x: 0, y: 0 });
    const at = toCanvas(metricsAt(), place.x, place.y);
    expect({
      frame: scene.balls.eyes.frame.name,
      x: scene.balls.eyes.x,
      y: scene.balls.eyes.y,
    }).toEqual({ frame: FRAMES.eyes, x: at.x, y: at.y });
  });

  it("half shuts its eyes as it drops home", async () => {
    const { scene, shell, run } = await startBoard();

    shell.show({ ball: ballAt(3, { y: 4, home: true }) });
    run.advance(16);

    expect(scene.balls.eyes.frame.name).toBe(FRAMES.yawn);
  });

  it("draws its eyes over its body", async () => {
    const { scene } = await startBoard();
    const { body, eyes } = scene.balls;

    expect({
      together: eyes.displayList === body.displayList,
      over: placeAmong(eyes) > placeAmong(body),
    }).toEqual({ together: true, over: true });
  });
});
