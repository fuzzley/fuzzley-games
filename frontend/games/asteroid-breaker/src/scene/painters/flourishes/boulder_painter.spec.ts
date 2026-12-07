import { commandsOf } from "@fz/phaser/testing";
import { ROCK_RADIUS } from "../../../rules/tuning";
import {
  MIDDLE,
  type StrokedLine,
  linesOf,
  metricsOf,
  onCanvas,
  roundsOf,
  startBoard,
  trianglesOf,
} from "../../../testing/belt_board";
import {
  CRACK_REACH,
  boulderInks,
} from "../../../view/effects/flourishes/boulder";
import {
  BOULDER_HOLD_MS,
  BOULDER_THROW_MS,
} from "../../../view/effects/flourishes/timing";
import type { BeltScene } from "../../belt_scene";
import { halosIn, isAt, logBoulderBreak } from "../../testing/flourish_helpers";

describe("a boulder's break", () => {
  /** Returns the lines a boulder's cracks are drawn in. */
  function cracksIn(scene: BeltScene): readonly StrokedLine[] {
    return linesOf(scene.kit.boulders.graphics);
  }

  it("cracks it from its middle toward its rim as it breaks, in a soft line, its core and a hot line", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);

    run.advance(32, 16);

    const { glow, core, hot } = boulderInks(shell.colors);
    const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    const radius = ROCK_RADIUS.boulder * metricsOf(shell).unit;
    const cracks = cracksIn(scene);
    expect({
      colors: new Set(cracks.map(({ color }) => color)),
      fromMiddle: cracks.every(
        ({ fromX, fromY }) =>
          Math.hypot(fromX - at.x, fromY - at.y) < 0.15 * radius,
      ),
      outward: cracks.every(
        ({ fromX, fromY, toX, toY }) =>
          Math.hypot(toX - at.x, toY - at.y) >
          Math.hypot(fromX - at.x, fromY - at.y),
      ),
    }).toEqual({
      colors: new Set([glow, core, hot]),
      fromMiddle: true,
      outward: true,
    });
  });

  it("runs its cracks out to its rim while the field holds still", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);
    const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    const longest = (): number =>
      Math.max(
        ...cracksIn(scene).map(({ toX, toY }) =>
          Math.hypot(toX - at.x, toY - at.y),
        ),
      );
    run.advance(32, 16);
    const early = longest();

    run.advance(BOULDER_HOLD_MS, 16);

    expect([early < longest(), longest()]).toEqual([
      true,
      expect.closeTo(
        CRACK_REACH * ROCK_RADIUS.boulder * metricsOf(shell).unit,
        6,
      ),
    ]);
  });

  it("glows about it in its glow's color as it cracks", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);

    run.advance(48, 16);

    expect(halosIn(scene, boulderInks(shell.colors).glow)).toHaveLength(1);
  });

  it("throws a ring out from it in its core once the field moves on, and none before", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);
    run.advance(16);
    const before = trianglesOf(scene.kit.boulders.graphics).length;

    run.advance(BOULDER_HOLD_MS + 100, 16);

    const ring = roundsOf(scene.kit.boulders.graphics);
    const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    expect({
      before,
      ring: ring.map((round) => [isAt(round, at), round.color]),
      outside:
        (ring[0]?.inner ?? 0) >
        ROCK_RADIUS.boulder * metricsOf(shell).unit * 0.9,
    }).toEqual({
      before: 0,
      ring: [[true, boulderInks(shell.colors).core]],
      outside: true,
    });
  });

  it("puts it all away once its beats are over", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);

    run.advance(BOULDER_HOLD_MS + BOULDER_THROW_MS + 32, 16);

    expect({
      drawn: commandsOf(scene.kit.boulders.graphics),
      glow: halosIn(scene, boulderInks(shell.colors).glow).length,
    }).toEqual({ drawn: [], glow: 0 });
  });
});
