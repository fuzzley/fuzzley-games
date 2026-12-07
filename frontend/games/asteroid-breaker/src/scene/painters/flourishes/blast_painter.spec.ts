import { commandsOf } from "@fz/phaser/testing";
import type { Rock } from "../../../rules/rocks/rocks";
import { ROCK_RADIUS } from "../../../rules/tuning";
import {
  DARK,
  type FakeShell,
  MIDDLE,
  bandsOf,
  linesOf,
  metricsOf,
  onCanvas,
  roundsOf,
  startBoard,
  stillness,
  toMillionths,
} from "../../../testing/belt_board";
import { PICTURE_TORUS, placeRock } from "../../../testing/field_picture";
import { falling, rising } from "../../../testing/numbers";
import {
  BLAST_EMBERS,
  blastInks,
} from "../../../view/effects/flourishes/blast";
import {
  BLAST_FLASH_MS,
  BLAST_MS,
  BLAST_RING_MS,
  FLASH_MS,
} from "../../../view/effects/flourishes/timing";
import type { BeltScene } from "../../belt_scene";
import {
  flashOf,
  halosIn,
  isAt,
  isDisc,
  keeperOf,
  overTime,
} from "../../testing/flourish_helpers";
import { MOST_BLASTS } from "./blast_painter";

/** Logs the blast of a medium volatile rock on a shell's field, reaching 4, and returns the rock. */
function logBlast(
  shell: FakeShell,
  x: number = MIDDLE.x,
  y: number = MIDDLE.y,
): Rock {
  const rock = placeRock(shell.field, "medium", x, y, "volatile");
  shell.field.events.addRock("blast", rock, 4);
  return rock;
}

/** Returns each band a blast fills, its ring's lines or its still ring, as where its middle is on the canvas, how far out it runs, and its color. */
function blastRings(
  scene: BeltScene,
): readonly { x: number; y: number; radius: number; color: number }[] {
  return roundsOf(scene.kit.blasts.graphics)
    .filter((round) => !isDisc(round))
    .map(({ x, y, inner, outer, color }) => ({
      x,
      y,
      radius: (inner + outer) / 2,
      color,
    }));
}

/** Returns whether a blast fills a disc in a color. */
function discIn(scene: BeltScene, color: number): boolean {
  return roundsOf(scene.kit.blasts.graphics).some(
    (round) => isDisc(round) && round.color === color,
  );
}

/** Sets a shell up to color its field in a dark palette. */
function darkly(shell: FakeShell): void {
  shell.colors = DARK;
}

/** Each palette's mode a blast's specs color the field in, and how a shell is set up for it. */
const MODES = [
  ["light", (): void => undefined],
  ["dark", darkly],
] as const;

describe("a blast", () => {
  it.each(MODES)(
    "sweeps its ring out from where it went off in a %s palette: two soft bands outside it, its middle in the rock's ink, and a hot inner edge",
    async (_, setUp) => {
      const { shell, run, scene } = await startBoard(setUp);
      logBlast(shell);

      run.advance(16);

      const { ink, soft, hot } = blastInks(shell.colors);
      const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
      const rings = blastRings(scene);
      expect({
        at: rings.every((ring) => isAt(ring, at)),
        colors: rings.map(({ color }) => color),
        outsideIn: falling(rings.map(({ radius }) => radius)),
      }).toEqual({ at: true, colors: [soft, soft, ink, hot], outsideIn: true });
    },
  );

  it("spreads its ring toward its reach as it goes, never past it", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell);
    run.advance(16);

    const radii = overTime(
      run,
      BLAST_RING_MS - 50,
      25,
      () => blastRings(scene)[2]?.radius ?? 0,
    );

    expect({
      spreads: rising(radii),
      within: (radii.at(-1) ?? Infinity) < 4 * metricsOf(shell).unit,
    }).toEqual({ spreads: true, within: true });
  });

  it.each(MODES)(
    "flashes a disc and glows in its soft light as it goes off in a %s palette, both gone once its flash has faded",
    async (_, setUp) => {
      const { shell, run, scene } = await startBoard(setUp);
      logBlast(shell);
      const { hot, soft } = blastInks(shell.colors);
      const flash = (): readonly [boolean, number] => [
        discIn(scene, hot),
        halosIn(scene, soft).length,
      ];
      run.advance(16);
      const flashing = flash();

      run.advance(BLAST_FLASH_MS, 16);

      expect([flashing, flash()]).toEqual([
        [true, 1],
        [false, 0],
      ]);
    },
  );

  it("throws embers that fly out and are gone within its time", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell);
    run.advance(100, 25);
    const streaks = (): number =>
      commandsOf(scene.kit.blasts.graphics).filter(
        ({ kind }) => kind === "lineTo",
      ).length;
    const flying = streaks();

    run.advance(BLAST_MS, 25);

    expect([flying, streaks()]).toEqual([BLAST_EMBERS, 0]);
  });

  it("throws each ember outward from where it went off, its streak trailing its head, in the ember's color", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell);

    run.advance(100, 25);

    const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
    const streaks = linesOf(scene.kit.blasts.graphics);
    expect({
      outward: streaks.every(
        ({ fromX, fromY, toX, toY }) =>
          Math.hypot(toX - at.x, toY - at.y) >
          Math.hypot(fromX - at.x, fromY - at.y),
      ),
      colors: new Set(streaks.map(({ color }) => color)),
    }).toEqual({
      outward: true,
      colors: new Set([blastInks(shell.colors).ember]),
    });
  });

  it.each(MODES)(
    "lights the rocks near it in its soft light in a %s palette, where it went off, fading as its ring sweeps out",
    async (_, setUp) => {
      const { shell, run, scene } = await startBoard(setUp);
      logBlast(shell);
      const { light } = scene.kit.blasts;
      const at = onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y);
      run.advance(16);
      const first = { x: light.x, y: light.y, intensity: light.intensity };

      const later = overTime(
        run,
        BLAST_RING_MS - 50,
        25,
        () => light.intensity,
      );
      run.advance(100, 25);

      expect({
        at: [first.x, first.y],
        color: [light.color.r, light.color.g, light.color.b].map((c) =>
          Math.round(c * 255),
        ),
        fading: falling([first.intensity, ...later]),
        out: light.visible,
      }).toEqual({
        at: [at.x, at.y],
        color: [
          (blastInks(shell.colors).soft >> 16) & 0xff,
          (blastInks(shell.colors).soft >> 8) & 0xff,
          blastInks(shell.colors).soft & 0xff,
        ],
        fading: true,
        out: false,
      });
    },
  );

  it("is among the lights the rocks are lit by, with its light past an edge", async () => {
    const { scene } = await startBoard();

    expect(scene.lights.lights).toEqual(
      expect.arrayContaining([scene.kit.blasts.light, scene.kit.blasts.beyond]),
    );
  });

  it("lights the rocks past an edge its light reaches across, where its copy there went off", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell, 1, MIDDLE.y);

    run.advance(16);

    const { light, beyond } = scene.kit.blasts;
    const metrics = metricsOf(shell);
    expect({
      light: [light.visible, light.x],
      beyond: [beyond.visible, beyond.x, beyond.y, beyond.intensity],
    }).toEqual({
      light: [true, onCanvas(metrics, 1, MIDDLE.y).x],
      beyond: [
        true,
        onCanvas(metrics, 1 + PICTURE_TORUS.width, MIDDLE.y).x,
        onCanvas(metrics, 1, MIDDLE.y).y,
        light.intensity,
      ],
    });
  });

  it.each([
    [1, 3, 1 + PICTURE_TORUS.width, 3],
    [3, 1, 3, 1 + PICTURE_TORUS.height],
  ])(
    "lights the rocks past the nearer edge only of a blast in a corner, at (%d, %d)",
    async (x, y, beyondX, beyondY) => {
      const { shell, run, scene } = await startBoard();
      logBlast(shell, x, y);

      run.advance(16);

      const { beyond } = scene.kit.blasts;
      const at = onCanvas(metricsOf(shell), beyondX, beyondY);
      expect([beyond.x, beyond.y]).toEqual([at.x, at.y]);
    },
  );

  it("lights nothing past an edge its light doesn't reach", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell);

    run.advance(16);

    expect(scene.kit.blasts.beyond.visible).toBe(false);
  });

  it("shows as many blasts at once as a chain of volatile rocks sets off", async () => {
    const { shell, run, scene } = await startBoard();
    for (let i = 0; i < MOST_BLASTS; i++) {
      logBlast(shell, 8 + 4 * i, MIDDLE.y);
    }

    run.advance(16);

    const middles = new Set(blastRings(scene).map(({ x }) => Math.round(x)));
    expect(middles.size).toBe(MOST_BLASTS);
  });

  it("neither flashes nor lights the rocks within the gap after a held hit's flash, but sweeps its ring", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addRock("hit", keeperOf(shell.field));
    run.advance(FLASH_MS + 32);
    logBlast(shell);

    run.advance(16);

    const { soft } = blastInks(shell.colors);
    expect({
      lit: scene.kit.blasts.light.visible,
      glow: halosIn(scene, soft).length,
      ring: blastRings(scene).length > 0,
    }).toEqual({ lit: false, glow: 0, ring: true });
  });

  it("shows one still ring at its reach in the rock's ink where motion isn't welcome, lighting nothing", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    logBlast(shell);

    run.advance(100, 25);

    const metrics = metricsOf(shell);
    const at = onCanvas(metrics, MIDDLE.x, MIDDLE.y);
    expect({
      rings: blastRings(scene).map(({ x, y, radius, color }) => [
        x,
        y,
        radius,
        color,
      ]),
      rounds: roundsOf(scene.kit.blasts.graphics).length,
      lit: scene.kit.blasts.light.visible,
    }).toEqual({
      rings: [
        [
          expect.closeTo(at.x, 6),
          expect.closeTo(at.y, 6),
          expect.closeTo(4 * metrics.unit, 6),
          blastInks(shell.colors).ink,
        ],
      ],
      rounds: 1,
      lit: false,
    });
  });

  it("puts its still ring away once it is over", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    logBlast(shell);

    run.advance(BLAST_MS + 32, 16);

    expect(commandsOf(scene.kit.blasts.graphics)).toEqual([]);
  });

  it("draws its ring on both sides of an edge it reaches across", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell, 1, MIDDLE.y);

    run.advance(16);

    const metrics = metricsOf(shell);
    const middles = new Set(
      blastRings(scene).map(({ x }) => Math.round(x * 1000) / 1000),
    );
    expect([...middles]).toEqual(
      [
        onCanvas(metrics, 1, MIDDLE.y).x,
        onCanvas(metrics, 1 + PICTURE_TORUS.width, MIDDLE.y).x,
      ].map((x) => Math.round(x * 1000) / 1000),
    );
  });

  it("puts everything away once it is over", async () => {
    const { shell, run, scene } = await startBoard();
    logBlast(shell);

    run.advance(BLAST_MS + 32, 16);

    expect({
      drawn: commandsOf(scene.kit.blasts.graphics),
      lit: [scene.kit.blasts.light.visible, scene.kit.blasts.beyond.visible],
    }).toEqual({ drawn: [], lit: [false, false] });
  });
});

describe("a set piece's vent", () => {
  it("vents a blast from its heart, sweeping no ring of its own", async () => {
    const { shell, run, scene } = await startBoard();
    const boulder = placeRock(shell.field, "boulder", 30, 20, "stormheart");
    shell.field.events.addRock("vented", boulder, 6);

    run.advance(48, 16);

    expect({
      blast: roundsOf(scene.kit.blasts.graphics).length > 0,
      rings: bandsOf(scene.kit.rings.graphics).length,
    }).toEqual({ blast: true, rings: 0 });
  });

  it("keeps a blast's still ring at the vent's reach where motion isn't welcome", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    const boulder = placeRock(shell.field, "boulder", 30, 20, "stormheart");
    shell.field.events.addRock("vented", boulder, 6);

    run.advance(48, 16);

    const { unit } = metricsOf(shell);
    expect(
      roundsOf(scene.kit.blasts.graphics).map(({ inner, outer }) =>
        toMillionths((inner + outer) / 2 / unit),
      ),
    ).toEqual([6]);
  });

  it("vents its blast from a small rock's heart, its ring starting within a medium one", async () => {
    const { shell, run, scene } = await startBoard();
    const boulder = placeRock(shell.field, "boulder", 30, 20, "stormheart");
    shell.field.events.addRock("vented", boulder, 6);

    run.advance(16);

    const { unit } = metricsOf(shell);
    expect(
      blastRings(scene).every(
        ({ radius }) => radius < ROCK_RADIUS.medium * unit,
      ),
    ).toBe(true);
  });

  it("flashes the vent's blast, lighting the rocks near it, where its held hit flashes nothing", async () => {
    const { shell, run, scene } = await startBoard();
    const boulder = placeRock(shell.field, "boulder", 30, 20, "stormheart");
    shell.field.events.addRock("hit", boulder);
    shell.field.events.addRock("vented", boulder, 6);

    run.advance(16);

    expect({
      lit: scene.kit.blasts.light.visible,
      held: flashOf(scene),
    }).toEqual({ lit: true, held: null });
  });
});
