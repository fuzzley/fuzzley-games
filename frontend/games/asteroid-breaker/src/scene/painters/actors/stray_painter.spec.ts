import { stepsIn } from "../../../rules/stepper";
import { STRAY_RADIUS } from "../../../rules/tuning";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  metricsOf,
  onCanvas,
  overASecond,
  shownAt,
  startBoard,
  stillness,
  withShip,
} from "../../../testing/belt_board";
import { placeStray, shipOf } from "../../../testing/field_picture";
import { STRAY_DROP } from "../../../view/art/art";
import { BLINK_MS } from "../../../view/art/ship/faces";
import {
  ADRIFT_FRAMES,
  eyesFrame,
  eyesShift,
} from "../../../view/art/ship/pilot_art";

describe("the stray", () => {
  it("draws the stray adrift in its bubble, its pilot low in it in its ink, pleading, looking the way it drifts between pods", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    placeStray(shell.field, 30, 20, 0.5, 3);

    run.advance(16);

    const metrics = metricsOf(shell);
    const sits = 20 + STRAY_DROP * STRAY_RADIUS;
    const shift = eyesShift({ x: Math.cos(0.5), y: Math.sin(0.5) }, "adrift", {
      x: 0,
      y: 0,
    });
    const { bubble, pilot, eyes } = scene.kit.strays.adrift;
    expect({
      bubble: shownAt(bubble),
      pilot: shownAt(pilot),
      fur: pilot.frame.name,
      ink: pilot.tintTopLeft,
      eyes: shownAt(eyes),
      face: eyes.frame.name,
    }).toEqual({
      bubble: onCanvas(metrics, 30, 20),
      pilot: onCanvas(metrics, 30, sits),
      fur: ADRIFT_FRAMES.fur,
      ink: ART_PALETTE.pilots[3],
      eyes: onCanvas(metrics, 30 + shift.x, sits + shift.y),
      face: eyesFrame("adrift", "plead"),
    });
  });

  it("turns the stray's eyes on the pod, where it is drawn between its last place and its next", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      stillness(each);
      withShip(each);
      each.alpha = 0.5;
    });
    const ship = shipOf(shell.field);
    ship.lastX = ship.x - 2;
    // Straight below where the pod is drawn, so it looks straight up.
    placeStray(shell.field, ship.x - 1, ship.y + 10, 0.5);

    run.advance(16);

    const sits = ship.y + 10 + STRAY_DROP * STRAY_RADIUS;
    const shift = eyesShift({ x: 0, y: -1 }, "adrift", { x: 0, y: 0 });
    expect(shownAt(scene.kit.strays.adrift.eyes)).toEqual(
      onCanvas(metricsOf(shell), ship.x - 1 + shift.x, sits + shift.y),
    );
  });

  it("blinks the stray's eyes now and then where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard();
    placeStray(shell.field, 30, 20, 0.5, 0);
    shell.field.steps = stepsIn(BLINK_MS.every);
    const { eyes } = scene.kit.strays.adrift;

    run.advance(16);

    expect(eyes.frame.name).toBe(eyesFrame("adrift", "blink"));
  });

  it("draws the stray between its last place and its next, off the field as it comes in", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.alpha = 0.5;
    });
    const stray = placeStray(shell.field, -1, 20);
    stray.lastX = -2;

    run.advance(16);

    expect(shownAt(scene.kit.strays.adrift.bubble)).toEqual(
      onCanvas(metricsOf(shell), -1.5, 20),
    );
  });

  it("bobs its pilot in its bubble where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard();
    placeStray(shell.field, 30, 20);
    const { bubble, pilot } = scene.kit.strays.adrift;

    const seen = {
      bubble: overASecond(run, () => bubble.y).size,
      pilot: overASecond(run, () => pilot.y).size,
    };

    expect(seen.bubble).toBe(1);
    expect(seen.pilot).toBeGreaterThan(1);
  });

  it("draws nothing while no stray is adrift", async () => {
    const { scene } = await startBoard();

    const { bubble, pilot, eyes } = scene.kit.strays.adrift;

    expect([bubble, pilot, eyes].map(shownAt)).toEqual([null, null, null]);
  });
});
