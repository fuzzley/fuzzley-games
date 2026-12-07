import type { SceneRun } from "@fz/phaser/testing";
import { TURN } from "../../../rules/angles";
import { atControls } from "../../../rules/ship/pilots";
import type { Ship } from "../../../rules/ship/ship";
import { stepsIn } from "../../../rules/stepper";
import { DASH_RECHARGE_MS, STATIC_MOST } from "../../../rules/tuning";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  type FakeShell,
  isShown,
  metricsOf,
  onCanvas,
  overASecond,
  shown,
  startBoard,
  stepping,
  stillness,
  withShip,
  zoomOf,
} from "../../../testing/belt_board";
import { placeRock, shipOf } from "../../../testing/field_picture";
import { across } from "../../../rules/torus";
import { DASH_LEAN } from "../../../view/art/ship/faces";
import {
  eyesFrame,
  eyesShift,
  furFrame,
  sparkCore,
} from "../../../view/art/ship/pilot_art";
import {
  ENGINES_BEHIND,
  FLICKER_FRAMES,
  POD_ALPHAS,
  POD_FRAMES,
  RIM_FLASH,
  flameFrame,
  flameShare,
  gaugeFrame,
  rimFlashAlpha,
} from "../../../view/art/ship/pod_shape";
import { ROCK_ATLAS } from "../../atlas";
import type { BeltScene } from "../../belt_scene";
import type { Copies } from "../copies";

describe("the pod", () => {
  /**
   * Returns what the hull, the guard's ring and the flame showed over a
   * second, each as the set of what it was, the ring's alpha among them.
   */
  function guardingOf(
    run: SceneRun<BeltScene>,
    scene: BeltScene,
  ): {
    readonly hull: ReadonlySet<boolean>;
    readonly ring: ReadonlySet<number | null>;
    readonly flame: ReadonlySet<boolean>;
  } {
    const { hull, guard, flame } = scene.kit.ship;
    return {
      hull: overASecond(run, () => isShown(hull)),
      ring: overASecond(run, () =>
        isShown(guard) ? (guard.images[0]?.alpha ?? null) : null,
      ),
      flame: overASecond(run, () => isShown(flame)),
    };
  }

  /**
   * What a pod nothing can touch shows over a second, with no thrust pushing
   * it: its hull steadily, within its ring blinking, and no flame.
   */
  const UNTOUCHABLE = {
    hull: new Set([true]),
    ring: new Set([1, POD_ALPHAS.guardBetween]),
    flame: new Set([false]),
  };

  /** Heads a ship at an angle off the axes, where it headed a step ago too. */
  function turn(ship: Ship, angle: number): void {
    ship.angle = angle;
    ship.lastAngle = angle;
  }

  /** Returns how far a part is drawn from another, in field units, its first copies'. */
  function offsetOf(
    shell: FakeShell,
    part: Copies,
    from: Copies,
  ): { readonly x: number; readonly y: number } {
    const { unit } = metricsOf(shell);
    const [at, middle] = [part, from].map((copies) => shown(copies)[0]);
    return {
      x: ((at?.x ?? Number.NaN) - (middle?.x ?? Number.NaN)) / unit,
      y: ((at?.y ?? Number.NaN) - (middle?.y ?? Number.NaN)) / unit,
    };
  }

  it("draws the hull where the pod is, lit and turned as it heads", async () => {
    const { shell, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    const image = scene.kit.ship.hull.images[0];

    // Phaser keeps a rotation within half a turn either way of none.
    const turnedOff = across(image?.rotation ?? Number.NaN, ship.angle, TURN);

    expect([
      shown(scene.kit.ship.hull)[0],
      image?.texture.key,
      image?.frame.name,
    ]).toEqual([
      onCanvas(metricsOf(shell), ship.x, ship.y),
      ROCK_ATLAS,
      POD_FRAMES.hull,
    ]);
    expect(turnedOff).toBeCloseTo(0, 9);
  });

  it("seats the pilot at the controls upright in the canopy, in its ink, its fur flat", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    turn(ship, 0.5);
    const pilot = atControls(shell.field.crew);

    run.advance(16);

    const image = scene.kit.ship.fur.images[0];
    expect([
      shown(scene.kit.ship.fur)[0],
      image?.frame.name,
      image?.tintTopLeft,
      image?.rotation,
    ]).toEqual([
      onCanvas(metricsOf(shell), ship.x, ship.y),
      furFrame(0, 0),
      ART_PALETTE.pilots[pilot ?? 0],
      0,
    ]);
  });

  it("turns the pilot's eyes the way the pod heads, with nothing near", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    turn(shipOf(shell.field), 0.5);

    run.advance(16);

    const shift = eyesShift({ x: Math.cos(0.5), y: Math.sin(0.5) }, "pod", {
      x: 0,
      y: 0,
    });
    const { x, y } = offsetOf(shell, scene.kit.ship.eyes, scene.kit.ship.fur);
    expect(x).toBeCloseTo(shift.x, 9);
    expect(y).toBeCloseTo(shift.y, 9);
  });

  it("turns the pilot's eyes on a rock near the pod", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    turn(ship, 0.5);
    // Straight below the pod, so it looks straight down.
    placeRock(shell.field, "small", ship.x, ship.y + 3);

    run.advance(16);

    const shift = eyesShift({ x: 0, y: 1 }, "pod", { x: 0, y: 0 });
    const { x, y } = offsetOf(shell, scene.kit.ship.eyes, scene.kit.ship.fur);
    expect(x).toBeCloseTo(shift.x, 9);
    expect(y).toBeCloseTo(shift.y, 9);
  });

  it("shows the pilot's face as the field shows it, dizzy after a knock", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    shell.field.events.addKnocked(ship.x, ship.y, 1, shell.field.crew, 1, 0);

    run.advance(16);

    expect(scene.kit.ship.eyes.images[0]?.frame.name).toBe(
      eyesFrame("pod", "dizzy"),
    );
  });

  it("forgets the last field's knock as a new field starts", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      stillness(each);
    });
    const ship = shipOf(shell.field);
    shell.field.events.addKnocked(ship.x, ship.y, 1, shell.field.crew, 1, 0);
    run.advance(16);

    withShip(shell);
    run.advance(16);

    expect(scene.kit.ship.eyes.images[0]?.frame.name).toBe(
      eyesFrame("pod", "rest"),
    );
  });

  it("squeezes the pilot's eyes shut and leans its fur back in a dash, the streaks behind", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      stillness(each);
    });
    const ship = shipOf(shell.field);
    turn(ship, 0.5);
    ship.dashSteps = 10;

    run.advance(16);

    const { eyes, fur, streaks } = scene.kit.ship;
    expect([
      eyes.images[0]?.frame.name,
      fur.images[0]?.frame.name,
      fur.images[0]?.rotation,
      shown(streaks)[0],
      streaks.images[0]?.rotation,
    ]).toEqual([
      eyesFrame("pod", "squeeze"),
      furFrame(0, DASH_LEAN),
      0.5,
      onCanvas(metricsOf(shell), ship.x, ship.y),
      0.5,
    ]);
  });

  it("eases the pilot's fur into a thrust where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      stepping(each);
    });
    shell.field.steer.thrust = 1;
    const { fur } = scene.kit.ship;

    run.advance(16);
    const easing = fur.images[0]?.frame.name;
    run.advance(200);

    expect([easing, fur.images[0]?.frame.name]).toEqual([
      furFrame(0, 0.5),
      furFrame(0, 1),
    ]);
  });

  it("settles the pilot's fur and puts the flame out once the wave is cleared, though its field stands still", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const { fur, flame } = scene.kit.ship;
    shipOf(shell.field).held.thrust = 1;
    run.advance(200);
    const leaning = fur.images[0]?.frame.name;
    shell.field.cleared = true;

    run.advance(1000);

    expect([leaning, fur.images[0]?.frame.name, isShown(flame)]).toEqual([
      furFrame(0, 1),
      furFrame(0, 0),
      false,
    ]);
  });

  it("fades the rim's flash under way as the wave is cleared, though its field stands still", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    const { flash } = scene.kit.ship;
    ship.rechargeSteps = 1;
    run.advance(16);
    ship.rechargeSteps = 0;
    run.advance(16);
    const chargedAt = scene.time.now;
    const flashing = isShown(flash);
    shell.field.cleared = true;

    run.advance(RIM_FLASH.ms / 2);

    expect([
      flashing,
      Number((flash.images[0]?.alpha ?? 0).toFixed(6)),
    ]).toEqual([
      true,
      Number(rimFlashAlpha(scene.time.now - chargedAt).toFixed(6)),
    ]);
  });

  it("ends the dash's streaks once the wave is cleared", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).dashSteps = 10;
    run.advance(16);
    const dashing = isShown(scene.kit.ship.streaks);
    shell.field.cleared = true;

    run.advance(16);

    expect([dashing, isShown(scene.kit.ship.streaks)]).toEqual([true, false]);
  });

  it("brings the next pod in charged, though the last was lost recharging", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).rechargeSteps = 1;
    run.advance(16);
    const next = shipOf(shell.field);
    shell.field.ship = null;
    run.advance(16);
    shell.field.ship = next;
    next.rechargeSteps = 0;

    run.advance(16);

    expect(isShown(scene.kit.ship.flash)).toBe(false);
  });

  it("brings the next pod in with its pilot's fur at rest, though the last was lost thrusting", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const next = shipOf(shell.field);
    next.held.thrust = 1;
    run.advance(200);
    const leaning = scene.kit.ship.fur.images[0]?.frame.name;
    shell.field.ship = null;
    run.advance(16);
    shell.field.ship = next;
    next.held.thrust = 0;

    run.advance(16);

    expect([leaning, scene.kit.ship.fur.images[0]?.frame.name]).toEqual([
      furFrame(0, 1),
      furFrame(0, 0),
    ]);
  });

  it("lifts the pilot's fur with static, sparking on end in the pilot's ink", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shell.field.charge.level = STATIC_MOST;
    const pilot = atControls(shell.field.crew) ?? 0;

    run.advance(16);

    const { fur, sparkHalos, sparkCores } = scene.kit.ship;
    expect([
      fur.images[0]?.frame.name,
      isShown(sparkHalos),
      sparkHalos.images[0]?.tintTopLeft,
      isShown(sparkCores),
      sparkCores.images[0]?.tintTopLeft,
    ]).toEqual([
      furFrame(3, 0),
      true,
      ART_PALETTE.pilots[pilot],
      true,
      sparkCore(ART_PALETTE.pilots[pilot] ?? 0, ART_PALETTE),
    ]);
  });

  it("shows no sparks below the fur on end", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    // Static's second step, ×3, the fur standing.
    shell.field.charge.level = 20;

    run.advance(16);

    const { fur, sparkHalos, sparkCores } = scene.kit.ship;
    expect([
      fur.images[0]?.frame.name,
      isShown(sparkHalos),
      isShown(sparkCores),
    ]).toEqual([furFrame(2, 0), false, false]);
  });

  it("draws the glass and the glint over the pilot in every pod", async () => {
    const { shell, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);

    const { glass, glint } = scene.kit.ship;

    expect([shown(glass)[0], shown(glint)[0], glint.images[0]?.alpha]).toEqual([
      onCanvas(metricsOf(shell), ship.x, ship.y),
      onCanvas(metricsOf(shell), ship.x, ship.y),
      POD_ALPHAS.glint[ART_PALETTE.mode],
    ]);
  });

  it("fills the rim's gauge as the dash recharges", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).rechargeSteps = stepsIn(DASH_RECHARGE_MS) / 4;

    run.advance(16);

    const { rim, flash } = scene.kit.ship;
    expect([rim.images[0]?.frame.name, isShown(flash)]).toEqual([
      gaugeFrame(0.75),
      false,
    ]);
  });

  it("flashes the rim once as the dash comes charged", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    ship.rechargeSteps = 1;
    run.advance(16);
    ship.rechargeSteps = 0;

    run.advance(16);

    const { rim, flash } = scene.kit.ship;
    expect([
      rim.images[0]?.frame.name,
      shown(flash)[0],
      flash.images[0]?.alpha,
    ]).toEqual([
      POD_FRAMES.rim,
      onCanvas(metricsOf(shell), ship.x, ship.y),
      rimFlashAlpha(0),
    ]);
  });

  it("shows no flash on a pod that was charged all along", async () => {
    const { scene } = await startBoard(withShip);

    expect(isShown(scene.kit.ship.flash)).toBe(false);
  });

  it("draws the flame behind the engines as long as the thrust", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      stillness(each);
    });
    const ship = shipOf(shell.field);
    turn(ship, 0.5);
    ship.held.thrust = 0.5;

    run.advance(16);

    const { flame } = scene.kit.ship;
    expect([
      shown(flame)[0],
      flame.images[0]?.frame.name,
      flame.images[0]?.scaleX,
      flame.images[0]?.scaleY,
    ]).toEqual([
      onCanvas(
        metricsOf(shell),
        ship.x - Math.cos(0.5) * ENGINES_BEHIND,
        ship.y - Math.sin(0.5) * ENGINES_BEHIND,
      ),
      flameFrame(0),
      flameShare(0.5) * zoomOf(shell),
      zoomOf(shell),
    ]);
  });

  it("flickers the flame where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      stepping(each);
    });
    shell.field.steer.thrust = 1;

    const frames = overASecond(
      run,
      () => scene.kit.ship.flame.images[0]?.frame.name,
    );

    expect(frames.size).toBe(FLICKER_FRAMES);
  });

  it("draws no flame while the pod doesn't thrust", async () => {
    const { scene } = await startBoard(withShip);

    expect(shown(scene.kit.ship.flame)).toEqual([null, null, null, null]);
  });

  it("draws no flame for a waiting pod, however hard the thrust held as it came", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    ship.waiting = true;
    ship.held.thrust = 1;

    const seen = guardingOf(run, scene);

    expect(seen).toEqual(UNTOUCHABLE);
  });

  it("blinks the guard's ring about a guarded pod", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).guardSteps = 1000;

    const seen = guardingOf(run, scene);

    expect(seen).toEqual(UNTOUCHABLE);
  });

  it("rings a waiting pod the same, as nothing can touch it either", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).waiting = true;

    const seen = guardingOf(run, scene);

    expect(seen).toEqual(UNTOUCHABLE);
  });

  it("shells and washes a pod the Shield guards", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shell.field.shielded = true;

    run.advance(16);

    const { shield, wash } = scene.kit.ship;
    const middle = onCanvas(
      metricsOf(shell),
      shipOf(shell.field).x,
      shipOf(shell.field).y,
    );
    expect([shown(shield)[0], shown(wash)[0], wash.images[0]?.alpha]).toEqual([
      middle,
      middle,
      POD_ALPHAS.wash[ART_PALETTE.mode],
    ]);
  });

  it("draws nothing of a pod between one and the next", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      each.field.shielded = true;
    });
    shell.field.ship = null;

    run.advance(16);

    const { ship } = scene.kit;
    expect(
      [
        ship.streaks,
        ship.flame,
        ship.wash,
        ship.hull,
        ship.glass,
        ship.fur,
        ship.sparkHalos,
        ship.sparkCores,
        ship.eyes,
        ship.rim,
        ship.flash,
        ship.glint,
        ship.shield,
        ship.guard,
      ].filter(isShown),
    ).toEqual([]);
  });
});
