import { stepsIn } from "../../../rules/stepper";
import { STRAY_RADIUS } from "../../../rules/tuning";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  type FakeShell,
  MIDDLE,
  metricsOf,
  onCanvas,
  overASecond,
  shardTints,
  shownAt,
  startBoard,
  stillness,
  withShip,
  zoomOf,
} from "../../../testing/belt_board";
import { placeStray, shipOf } from "../../../testing/field_picture";
import { STRAY_DROP } from "../../../view/art/art";
import { BLINK_MS } from "../../../view/art/ship/faces";
import {
  ADRIFT_FRAMES,
  eyesFrame,
  eyesShift,
} from "../../../view/art/ship/pilot_art";
import {
  BAIL_OUT_SPEED,
  bailOutWayOf,
} from "../../../view/effects/flourishes/flourish";
import {
  BAIL_OUT_BLINK_MS,
  BAIL_OUT_MS,
  BURST_SHARDS,
} from "../../../view/effects/flourishes/timing";
import {
  lastSerial,
  logShipLost,
  overTime,
  shownCount,
} from "../../testing/flourish_helpers";
import { BAIL_OUT_SCALE } from "./stray_painter";

/**
 * Returns how far a place on the canvas lies from a place on the field, and the
 * way, in radians.
 */
function fromPlace(
  shell: FakeShell,
  at: { readonly x: number; readonly y: number } | null,
  x: number,
  y: number,
): { readonly distance: number; readonly way: number } {
  const middle = onCanvas(metricsOf(shell), x, y);
  if (!at) return { distance: Number.NaN, way: Number.NaN };
  return {
    distance: Math.hypot(at.x - middle.x, at.y - middle.y),
    way: Math.atan2(at.y - middle.y, at.x - middle.x),
  };
}

/** Returns an angle as `Math.atan2()` gives it, between −π and π. */
function normalized(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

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

describe("a lost ship", () => {
  it("bursts into shards in the accent", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);

    run.advance(16);

    expect(shardTints(scene)).toEqual(
      Array.from({ length: BURST_SHARDS }, () => ART_PALETTE.accent),
    );
  });

  it("pops its pilot out in a bubble where it was lost, in its ink", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);

    run.advance(16);

    const { bubble, pilot, eyes } = scene.kit.strays.bailing;
    expect([
      shownAt(bubble),
      pilot.frame.name,
      pilot.tintTopLeft,
      eyes.frame.name,
      bubble.scale,
    ]).toEqual([
      onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y),
      ADRIFT_FRAMES.puffed,
      ART_PALETTE.pilots[2],
      eyesFrame("adrift", "eep"),
      zoomOf(shell) * BAIL_OUT_SCALE,
    ]);
  });

  it("floats the pilot up the field, leaning the way the event's serial says", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);
    run.advance(16);

    run.advance(500, 25);

    const { distance, way } = fromPlace(
      shell,
      shownAt(scene.kit.strays.bailing.bubble),
      MIDDLE.x,
      MIDDLE.y,
    );
    expect([distance, way]).toEqual([
      expect.closeTo(BAIL_OUT_SPEED * 0.5 * metricsOf(shell).unit, 6),
      expect.closeTo(normalized(bailOutWayOf(lastSerial(shell))), 6),
    ]);
  });

  it("turns the pilot's eyes back at where its pod was lost as it floats off", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);

    run.advance(16);

    const { pilot, eyes } = scene.kit.strays.bailing;
    const back = bailOutWayOf(lastSerial(shell)) + Math.PI;
    const shift = eyesShift(
      { x: Math.cos(back), y: Math.sin(back) },
      "adrift",
      { x: 0, y: 0 },
    );
    const { unit } = metricsOf(shell);
    expect([(eyes.x - pilot.x) / unit, (eyes.y - pilot.y) / unit]).toEqual([
      expect.closeTo(shift.x * BAIL_OUT_SCALE, 9),
      expect.closeTo(shift.y * BAIL_OUT_SCALE, 9),
    ]);
  });

  it("shows the pilot steadily, then blinks it as it goes", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);
    const { bubble } = scene.kit.strays.bailing;

    const steady = overTime(
      run,
      BAIL_OUT_BLINK_MS - 50,
      25,
      () => bubble.visible,
    );
    run.advance(50);
    const going = overTime(
      run,
      BAIL_OUT_MS - BAIL_OUT_BLINK_MS - 50,
      25,
      () => bubble.visible,
    );

    expect([new Set(steady), new Set(going)]).toEqual([
      new Set([true]),
      new Set([true, false]),
    ]);
  });

  it("puts the pilot away once it has gone", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);

    run.advance(BAIL_OUT_MS + 32);

    expect(shownCount(scene.kit.strays.bailing.parts)).toBe(0);
  });
});
