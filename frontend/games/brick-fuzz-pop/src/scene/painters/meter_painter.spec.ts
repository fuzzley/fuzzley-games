import { RADIUS } from "@fz/brick-wall/rules/field";
import {
  type Place,
  fieldMetrics,
  toCanvas,
} from "@fz/brick-wall/view/field_metrics";
import { viewport } from "@fz/phaser/testing/pure";
import { MOST_CHARGE } from "../../rules/tuning";
import { FRAMES } from "../../view/art/frames";
import {
  CANVAS,
  INSETS,
  metricsAt,
  showing,
  startBoard,
} from "../testing/wall_scene_harness";
import type { WallScene } from "../wall_scene";

/** Returns whether the meter's middle pip, straight under the waiting fuzzball, stands within half a pixel of under a place on the canvas. */
function middlePipUnder(scene: WallScene, middle: Place): boolean {
  const pip = scene.meter.pips[Math.floor(MOST_CHARGE / 2)];
  return Math.abs((pip?.x ?? 0) - middle.x) <= 0.5;
}

describe("MeterPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows five pips in an arc under the waiting fuzzball, lit from the left as far as the charge", async () => {
    // A unit large enough that a pip a degree or two off its place
    // stands a pixel or more off it.
    const canvas = { width: 1300, height: 1800 } as const;
    const { run, scene } = await startBoard((shell) => {
      shell.waiting = 3;
    }, canvas);

    run.key("keydown", "ArrowUp", "ArrowUp");
    run.key("keydown", "ArrowUp", "ArrowUp");
    run.advance(16);

    // As the art draws them: 20.5 of a cell of 40 from the fuzzball's
    // middle, 58° and 29° either side of straight under it.
    const metrics = metricsAt(canvas.width, canvas.height);
    const middle = toCanvas(metrics, 3, RADIUS);
    const reach = (20.5 / 40) * metrics.unit;
    const places = [-58, -29, 0, 29, 58].map((degrees) => ({
      x: middle.x + reach * Math.sin((degrees * Math.PI) / 180),
      y: middle.y + reach * Math.cos((degrees * Math.PI) / 180),
    }));
    // Each on whole pixels, so within half a pixel of its place.
    expect(
      scene.meter.pips.map((pip, at) => ({
        frame: pip.frame.name,
        placed:
          Math.abs(pip.x - (places[at]?.x ?? 0)) <= 0.5 &&
          Math.abs(pip.y - (places[at]?.y ?? 0)) <= 0.5,
      })),
    ).toEqual(
      [0, 1, 2, 3, 4].map((at) => ({
        frame: at < 2 ? FRAMES.meterOn : FRAMES.meterOff,
        placed: true,
      })),
    );
  });

  it("stands its pips on whole pixels", async () => {
    const { scene } = await startBoard((shell) => {
      shell.waiting = 3.3;
    });

    expect(
      scene.meter.pips.every(
        (pip) =>
          Number.isInteger(pip.x - pip.displayWidth / 2) &&
          Number.isInteger(pip.y - pip.displayHeight / 2),
      ),
    ).toBe(true);
  });

  it("lights every pip for a hot shot, whose charge is full", async () => {
    const { scene } = await startBoard((shell) => {
      shell.waiting = 3;
      shell.carried = "hot";
    });

    expect(scene.meter.pips.map((pip) => pip.frame.name)).toEqual(
      Array.from({ length: MOST_CHARGE }, () => FRAMES.meterOn),
    );
  });

  it("hides while the fuzzball is in the air", async () => {
    const { scene } = await startBoard();

    expect(showing(scene.meter.pips)).toBe(0);
  });

  it("hides as the fuzzball flies off", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.waiting = 3;
    });

    shell.waiting = null;
    run.advance(16);

    expect(showing(scene.meter.pips)).toBe(0);
  });

  it("shows again as the fuzzball waits where it flew from", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.waiting = 3;
    });
    shell.waiting = null;
    run.advance(16);

    shell.waiting = 3;
    run.advance(16);

    expect(showing(scene.meter.pips)).toBe(MOST_CHARGE);
  });

  it("follows the fuzzball to where the next round waits", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.waiting = 3;
    });

    shell.waiting = 5;
    run.advance(16);

    expect(middlePipUnder(scene, toCanvas(metricsAt(), 5, RADIUS))).toBe(true);
  });

  it("moves with the field as the chrome over it changes", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.waiting = 3;
    });
    const lopsided = { ...INSETS, left: 60 };

    shell.chrome = lopsided;
    run.advance(16);

    const metrics = fieldMetrics(
      viewport(CANVAS.width, CANVAS.height, 1, lopsided),
      shell.fieldShape,
    );
    expect(middlePipUnder(scene, toCanvas(metrics, 3, RADIUS))).toBe(true);
  });

  it("unlights its pips as the charge falls", async () => {
    const { run, scene } = await startBoard((shell) => {
      shell.waiting = 3;
    });
    run.key("keydown", "ArrowUp", "ArrowUp");
    run.key("keydown", "ArrowUp", "ArrowUp");
    run.advance(16);

    run.key("keydown", "ArrowDown", "ArrowDown");
    run.key("keydown", "ArrowDown", "ArrowDown");
    run.advance(16);

    expect(scene.meter.pips.map((pip) => pip.frame.name)).toEqual(
      Array.from({ length: MOST_CHARGE }, () => FRAMES.meterOff),
    );
  });
});
