import { ART_PALETTE } from "../../../testing/art_frames";
import {
  DARK,
  type FakeShell,
  metricsOf,
  onCanvas,
  startBoard,
  stepping,
  stillness,
  withShip,
  zoomOf,
} from "../../../testing/belt_board";
import { shipOf } from "../../../testing/field_picture";
import { FLOURISH } from "../../../view/art/art";
import {
  ENGINES,
  PUFF,
  puffAlpha,
  puffColors,
  puffRadius,
} from "../../../view/art/ship/pod_shape";
import { EXHAUST_MS } from "../../../view/effects/flourishes/timing";
import type { BeltScene } from "../../belt_scene";

/** Returns where each puff of exhaust alive is, and how fast it streams across. */
function exhaustOf(scene: BeltScene): readonly {
  readonly x: number;
  readonly y: number;
  readonly across: number;
}[] {
  const specks: { x: number; y: number; across: number }[] = [];
  scene.kit.exhaust.specks.forEachAlive((speck) => {
    specks.push({ x: speck.x, y: speck.y, across: speck.velocityX });
  }, null);
  return specks;
}

describe("the exhaust", () => {
  /**
   * Returns what sets a shell up with a ship heading right on a field that
   * steps, thrusting so hard.
   */
  function thrusting(thrust: number): (shell: FakeShell) => void {
    return (shell) => {
      withShip(shell);
      stepping(shell);
      const ship = shipOf(shell.field);
      ship.angle = 0;
      ship.lastAngle = 0;
      shell.field.steer.thrust = thrust;
    };
  }

  it("streams puffs from behind each engine in turn, back the way the pod heads, as it thrusts", async () => {
    const { shell, run, scene } = await startBoard(thrusting(1));

    run.advance(200);

    const ship = shipOf(shell.field);
    const [engine] = ENGINES;
    const metrics = metricsOf(shell);
    const behind = onCanvas(
      metrics,
      ship.lastX + (engine?.at.x ?? 0) - PUFF.behind,
      ship.lastY,
    );
    const specks = exhaustOf(scene);
    expect({
      some: specks.length > 0,
      behind: specks.every(({ x }) => x <= behind.x + 1e-6),
      back: specks.every(({ across }) => across < 0),
      sides: new Set(specks.map(({ y }) => Math.sign(y - behind.y))),
    }).toEqual({
      some: true,
      behind: true,
      back: true,
      sides: new Set([-1, 1]),
    });
  });

  it("streams them from the far side as the engines lie past an edge", async () => {
    const { shell, run, scene } = await startBoard((board) => {
      thrusting(1)(board);
      const ship = shipOf(board.field);
      ship.x = 0.5;
      ship.lastX = 0.5;
    });

    run.advance(100);

    const metrics = metricsOf(shell);
    const specks = exhaustOf(scene);
    expect({
      some: specks.length > 0,
      within: specks.every(
        ({ x }) => x >= metrics.x && x <= metrics.x + metrics.width,
      ),
    }).toEqual({ some: true, within: true });
  });

  /** Describes a puff alive: how far through its life it is, and its tint, alpha and scale. */
  interface Puff {
    readonly life: number;
    readonly tint: number;
    readonly alpha: number;
    readonly scale: number;
  }

  /** Returns each puff alive. */
  function puffsAlive(scene: BeltScene): readonly Puff[] {
    const puffs: Puff[] = [];
    scene.kit.exhaust.specks.forEachAlive((puff) => {
      puffs.push({
        life: puff.lifeT,
        tint: puff.tint,
        alpha: puff.alpha,
        scale: puff.scaleX,
      });
    }, null);
    return puffs;
  }

  /** Returns whether each channel of a color lies between the same channels of two others, give or take one for a rounding. */
  function isBetween(color: number, one: number, other: number): boolean {
    return [16, 8, 0].every((shift) => {
      const [c = 0, a = 0, b = 0] = [color, one, other].map(
        (each) => (each >> shift) & 0xff,
      );
      return c >= Math.min(a, b) - 1 && c <= Math.max(a, b) + 1;
    });
  }

  /** Returns a number rounded to six places, so two worked out alike compare equal. */
  function nearly(value: number): number {
    return Number(value.toFixed(6));
  }

  it("swells and fades each puff over its life", async () => {
    const { shell, run, scene } = await startBoard(thrusting(1));

    run.advance(200);

    const puffs = puffsAlive(scene);
    const zoom = zoomOf(shell);
    expect(
      puffs.map(({ alpha, scale }) => [nearly(alpha), nearly(scale)]),
    ).toEqual(
      puffs.map(({ life }) => [
        nearly(puffAlpha(life)),
        nearly((zoom * puffRadius(life)) / FLOURISH.puff),
      ]),
    );
  });

  it("starts each puff in the flame's hot middle, in the palette in play", async () => {
    const { shell, run, scene } = await startBoard(thrusting(1));
    run.advance(200);
    shell.colors = DARK;

    run.advance(32);

    const born = puffsAlive(scene).filter(({ life }) => life === 0);
    expect({
      some: born.length > 0,
      tints: new Set(born.map(({ tint }) => tint)),
    }).toEqual({ some: true, tints: new Set([puffColors(DARK)[0]]) });
  });

  it("fades each puff from the flame's body toward the field's muted text past its first fifth", async () => {
    const { run, scene } = await startBoard(thrusting(1));

    run.advance(200);

    const body = puffColors(ART_PALETTE)[1] ?? 0;
    const old = puffsAlive(scene).filter(({ life }) => life > 0.2);
    expect({
      some: old.length > 0,
      off: old.filter(({ tint }) => !isBetween(tint, body, ART_PALETTE.muted)),
    }).toEqual({ some: true, off: [] });
  });

  it("streams more the harder the ship thrusts", async () => {
    const full = await startBoard(thrusting(1));
    full.run.advance(200);
    const fully = exhaustOf(full.scene).length;
    const half = await startBoard(thrusting(0.5));

    half.run.advance(200);

    expect(exhaustOf(half.scene).length).toBeLessThan(fully);
  });

  it("streams no more once the field stands still, as its wave is cleared", async () => {
    const { shell, run, scene } = await startBoard(thrusting(1));
    run.advance(200);
    shell.field.cleared = true;

    run.advance(EXHAUST_MS + 50);

    expect(exhaustOf(scene)).toEqual([]);
  });

  it("counts a new field's steps from its own first frame", async () => {
    const { shell, run, scene } = await startBoard(thrusting(1));
    run.advance(200);
    // A field taken up far into its wave, its ship thrusting as it comes.
    thrusting(1)(shell);
    shell.field.steps = 10_000;

    run.advance(16);

    expect(exhaustOf(scene).length).toBeLessThanOrEqual(1);
  });

  it("streams none while the ship doesn't thrust", async () => {
    const { run, scene } = await startBoard(thrusting(0));

    run.advance(200);

    expect(exhaustOf(scene)).toEqual([]);
  });

  it("streams none where motion isn't welcome", async () => {
    const { run, scene } = await startBoard((board) => {
      thrusting(1)(board);
      stillness(board);
    });

    run.advance(200);

    expect(exhaustOf(scene)).toEqual([]);
  });
});
