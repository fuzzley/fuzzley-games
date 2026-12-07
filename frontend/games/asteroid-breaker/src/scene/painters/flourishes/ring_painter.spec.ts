import { easeOutCubic } from "@fz/core/math";
import { commandsOf } from "@fz/phaser/testing";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  type Band,
  type FakeShell,
  type FilledRound,
  MIDDLE,
  bandsOf,
  linesOf,
  metricsOf,
  onCanvas,
  roundsOf,
  startBoard,
  stillness,
  toMillionths,
  trianglesOf,
  withShip,
} from "../../../testing/belt_board";
import {
  PICTURE_TORUS,
  placeRock,
  shipOf,
} from "../../../testing/field_picture";
import { rising } from "../../../testing/numbers";
import { energyOf } from "../../../view/art/fx/energy";
import { boulderInks } from "../../../view/effects/flourishes/boulder";
import { farthestCorner } from "../../../view/effects/flourishes/cleared";
import {
  LOST_RING_REACH,
  RINGS,
  SHIELD_RING_REACH,
} from "../../../view/effects/flourishes/flourish";
import { RESCUE_RING } from "../../../view/effects/flourishes/rescue";
import {
  CLEARED_MS,
  RESCUE_MS,
  RING_MS,
  SLOW_MS,
  STILL_MARK_MS,
} from "../../../view/effects/flourishes/timing";
import type { BeltScene } from "../../belt_scene";
import {
  isAt,
  logBreak,
  logShipLost,
  overTime,
  rounded,
} from "../../testing/flourish_helpers";
import { RING_WIDTH } from "./ring_painter";

describe("the wave's clearing", () => {
  /** Logs a stone broken at a place on a shell's field, then the wave cleared. */
  function logClearing(shell: FakeShell, x: number, y: number): void {
    logBreak(shell, placeRock(shell.field, "small", x, y), 1, 0);
    shell.field.events.add("cleared", MIDDLE.x, MIDDLE.y);
  }

  /** Sets a shell up to play its sector's last wave. */
  function endingSector(shell: FakeShell): void {
    shell.endsSector = true;
  }

  /** Returns the wave's ring's line, the last band the ring painter fills, or null with none. */
  function waveRing(scene: BeltScene): FilledRound | null {
    return roundsOf(scene.kit.rings.graphics).at(-1) ?? null;
  }

  it("has the wave's ring wait as long as the slow would last, unslowed, at any other wave's last rock", async () => {
    const { shell, run, scene } = await startBoard();
    logClearing(shell, 20, 12);
    run.advance(16);

    run.advance(SLOW_MS - 50, 16);
    const waiting = waveRing(scene);
    run.advance(100, 16);

    expect([waiting, waveRing(scene) === null]).toEqual([null, false]);
  });

  it("has the wave's ring wait out the slow", async () => {
    const { shell, run, scene } = await startBoard(endingSector);
    logClearing(shell, 20, 12);
    run.advance(16);

    run.advance(SLOW_MS - 50, 16);
    const slowed = waveRing(scene);
    run.advance(100, 16);

    expect([slowed, waveRing(scene) === null]).toEqual([null, false]);
  });

  it("crosses the field with the wave's ring from where its last rock went, in the accent, toward the farthest corner", async () => {
    const { shell, run, scene } = await startBoard(endingSector);
    logClearing(shell, 20, 12);
    run.advance(SLOW_MS + 50, 16);
    const at = onCanvas(metricsOf(shell), 20, 12);
    const radius = (): number => {
      const ring = waveRing(scene);
      return ring === null ? 0 : (ring.inner + ring.outer) / 2;
    };
    const first = radius();

    run.advance(200, 16);

    const ring = waveRing(scene);
    expect({
      at: ring !== null && isAt(ring, at),
      color: ring?.color,
      crosses: radius() > first,
      within:
        radius() <
        farthestCorner(20, 12, PICTURE_TORUS) * metricsOf(shell).unit,
    }).toEqual({
      at: true,
      color: energyOf(ART_PALETTE.accent, ART_PALETTE).body,
      crosses: true,
      within: true,
    });
  });

  it("crosses it from where the clearing is logged with no rock broken", async () => {
    const { shell, run, scene } = await startBoard(endingSector);
    shell.field.events.add("cleared", MIDDLE.x, MIDDLE.y);

    run.advance(SLOW_MS + 50, 16);

    const ring = waveRing(scene);
    expect(
      ring !== null &&
        isAt(ring, onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y)),
    ).toBe(true);
  });

  it("draws the wave's ring with its sides within half a pixel of its circle, however far it has crossed", async () => {
    const { shell, run, scene } = await startBoard(endingSector);
    logClearing(shell, 1, 1);

    run.advance(CLEARED_MS - 60, 16);

    const kinds = commandsOf(scene.kit.rings.graphics).map(({ kind }) => kind);
    const last = kinds.lastIndexOf("fillStyle");
    const sides =
      kinds.slice(last).filter((kind) => kind === "fillTriangle").length / 2;
    const ring = waveRing(scene);
    const { pixelRatio } = metricsOf(shell);
    expect(
      (ring?.outer ?? Infinity) * (1 - Math.cos(Math.PI / sides)),
    ).toBeLessThanOrEqual(0.5 * pixelRatio);
  });

  it("is gone as the Cleared card opens", async () => {
    const { shell, run, scene } = await startBoard(endingSector);
    logClearing(shell, 20, 12);

    run.advance(CLEARED_MS + 32, 16);

    expect(trianglesOf(scene.kit.rings.graphics)).toEqual([]);
  });
});

describe("the still marks", () => {
  it.each([
    [
      "a dash's start",
      (shell: FakeShell): void => {
        shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);
      },
      RINGS.dashed.reach,
    ],
    [
      "a spent Shield",
      (shell: FakeShell): void => {
        shell.field.events.add("shielded", MIDDLE.x, MIDDLE.y);
      },
      RINGS.shielded.reach,
    ],
  ] as const)(
    "marks %s with a ring standing still at its reach where motion isn't welcome, for its time",
    async (_, log, reach) => {
      const { shell, run, scene } = await startBoard(stillness);
      log(shell);
      run.advance(48, 16);
      const early = bandsOf(scene.kit.rings.graphics);
      run.advance(STILL_MARK_MS / 2, 16);
      const later = bandsOf(scene.kit.rings.graphics);

      run.advance(STILL_MARK_MS, 16);

      const ring: Band = {
        ...rounded(onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y)),
        radius: toMillionths(reach * metricsOf(shell).unit),
        color: ART_PALETTE.accent,
        alpha: 0.9,
      };
      expect([early, later, bandsOf(scene.kit.rings.graphics)]).toEqual([
        [ring],
        [ring],
        [],
      ]);
    },
  );

  it("marks no dash's start where motion is welcome", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);

    run.advance(48, 16);

    expect(bandsOf(scene.kit.rings.graphics)).toEqual([]);
  });
});

describe("the sights", () => {
  it.each([
    [
      "a pickup let go from a rock",
      (shell: FakeShell): void => {
        shell.field.events.addPickup("dropped", 30, 20, "spread");
      },
    ],
    [
      "a pickup fading out",
      (shell: FakeShell): void => {
        shell.field.events.addPickup("faded", 30, 20, "spread");
      },
    ],
    [
      "a stray drifting in",
      (shell: FakeShell): void => {
        shell.field.events.addPilot("strayed", 30, 20, 3, shell.field.crew);
      },
    ],
  ] as const)(
    "sweeps a ring out from %s, in the accent, as its sound plays",
    async (_, log) => {
      const { shell, run, scene } = await startBoard();
      log(shell);
      run.advance(48, 16);
      const [first] = bandsOf(scene.kit.rings.graphics);

      run.advance(100, 16);

      const [ring] = bandsOf(scene.kit.rings.graphics);
      expect({
        at: ring && { x: ring.x, y: ring.y, color: ring.color },
        spreads: (ring?.radius ?? 0) > (first?.radius ?? Infinity),
      }).toEqual({
        at: {
          ...rounded(onCanvas(metricsOf(shell), 30, 20)),
          color: ART_PALETTE.accent,
        },
        spreads: true,
      });
    },
  );

  it("sweeps a stray's ring out once at the edge it comes in by, not past it", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addPilot("strayed", 0, MIDDLE.y, 3, shell.field.crew);

    run.advance(48, 16);

    expect(
      bandsOf(scene.kit.rings.graphics).map(({ x, y }) => ({ x, y })),
    ).toEqual([rounded(onCanvas(metricsOf(shell), 0, MIDDLE.y))]);
  });
});

describe("the rings", () => {
  it("sweeps a spent Shield's ring out from where it was spent, in the accent", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.add("shielded", MIDDLE.x, MIDDLE.y);

    run.advance(48, 16);

    const [ring] = bandsOf(scene.kit.rings.graphics);
    expect(ring && { x: ring.x, y: ring.y, color: ring.color }).toEqual({
      ...rounded(onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y)),
      color: ART_PALETTE.accent,
    });
  });

  it("spreads a ring toward its reach as it goes", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.add("shielded", MIDDLE.x, MIDDLE.y);
    run.advance(16);

    const radii = overTime(
      run,
      RING_MS - 50,
      25,
      () => bandsOf(scene.kit.rings.graphics)[0]?.radius ?? 0,
    );

    expect({
      spreads: rising(radii),
      within:
        (radii.at(-1) ?? Infinity) < SHIELD_RING_REACH * metricsOf(shell).unit,
    }).toEqual({ spreads: true, within: true });
  });

  it("fills a ring as a band of triangles as wide as a ring is, its sides within half a pixel of its circle, drawing no circle", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.add("shielded", MIDDLE.x, MIDDLE.y);

    run.advance(RING_MS - 50, 16);

    const { unit, pixelRatio } = metricsOf(shell);
    const commands = commandsOf(scene.kit.rings.graphics);
    const sides =
      commands.filter(({ kind }) => kind === "fillTriangle").length / 2;
    const [ring] = roundsOf(scene.kit.rings.graphics);
    const outer = ring?.outer ?? Infinity;
    expect({
      width: toMillionths((outer - (ring?.inner ?? 0)) / unit),
      within: outer * (1 - Math.cos(Math.PI / sides)) <= 0.5 * pixelRatio,
      circles: commands.filter(({ kind }) => kind === "arc").length,
    }).toEqual({ width: RING_WIDTH, within: true, circles: 0 });
  });

  it("puts a ring away once it is over", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.add("shielded", MIDDLE.x, MIDDLE.y);

    run.advance(RING_MS + 32);

    expect(bandsOf(scene.kit.rings.graphics)).toEqual([]);
  });

  it("sweeps a lost ship's ring out in the accent, to a lost ship's reach", async () => {
    const { shell, run, scene } = await startBoard();
    logShipLost(shell);
    run.advance(16);

    const radii = overTime(
      run,
      RING_MS - 50,
      25,
      () => bandsOf(scene.kit.rings.graphics)[0]?.radius ?? 0,
    );

    expect({
      color: bandsOf(scene.kit.rings.graphics)[0]?.color,
      within:
        (radii.at(-1) ?? Infinity) < LOST_RING_REACH * metricsOf(shell).unit,
      past: (radii.at(-1) ?? 0) > (LOST_RING_REACH / 2) * metricsOf(shell).unit,
    }).toEqual({ color: ART_PALETTE.accent, within: true, past: true });
  });

  it("throws a ring from a piece knocked off a set piece, in its boulder's core", async () => {
    const { shell, run, scene } = await startBoard();
    const piece = placeRock(shell.field, "medium", 30, 20, "iron");
    shell.field.events.addRock("shed", piece);

    run.advance(48, 16);

    const [ring] = bandsOf(scene.kit.rings.graphics);
    expect(ring && { x: ring.x, y: ring.y, color: ring.color }).toEqual({
      ...rounded(onCanvas(metricsOf(shell), 30, 20)),
      color: boulderInks(ART_PALETTE).core,
    });
  });

  it("sweeps a ring across an edge on both sides", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.add("shielded", 1, MIDDLE.y);

    run.advance(100, 25);

    const metrics = metricsOf(shell);
    expect(
      bandsOf(scene.kit.rings.graphics).map(({ x, y }) => ({ x, y })),
    ).toEqual([
      rounded(onCanvas(metrics, 1, MIDDLE.y)),
      rounded(onCanvas(metrics, 1 + PICTURE_TORUS.width, MIDDLE.y)),
    ]);
  });

  it("sweeps a ring across an edge once its band reaches across it, before its middle line does", async () => {
    const { shell, run, scene } = await startBoard();
    // Two frames after the Shield is spent, the ring's middle line stops a quarter of
    // its band's width short of the edge.
    const x = SHIELD_RING_REACH * easeOutCubic(32 / RING_MS) + RING_WIDTH / 4;
    shell.field.events.add("shielded", x, MIDDLE.y);

    run.advance(48);

    const metrics = metricsOf(shell);
    expect(
      bandsOf(scene.kit.rings.graphics).map(({ x, y }) => ({ x, y })),
    ).toEqual([
      rounded(onCanvas(metrics, x, MIDDLE.y)),
      rounded(onCanvas(metrics, x + PICTURE_TORUS.width, MIDDLE.y)),
    ]);
  });
});

describe("static stepping up", () => {
  it("sweeps a ring out from the pod, in the accent, as static rises to a step", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addStep(MIDDLE.x, MIDDLE.y, 2, false);
    run.advance(48, 16);
    const [first] = bandsOf(scene.kit.rings.graphics);

    run.advance(100, 16);

    const [ring] = bandsOf(scene.kit.rings.graphics);
    expect({
      at: ring && { x: ring.x, y: ring.y, color: ring.color },
      spreads: (ring?.radius ?? 0) > (first?.radius ?? Infinity),
      within:
        (ring?.radius ?? Infinity) <=
        RINGS.stepped.reach * metricsOf(shell).unit,
    }).toEqual({
      at: {
        ...rounded(onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y)),
        color: ART_PALETTE.accent,
      },
      spreads: true,
      within: true,
    });
  });

  it("sweeps no ring as static falls to a step, which the fur shows", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addStep(MIDDLE.x, MIDDLE.y, 1, true);

    run.advance(48, 16);

    expect(bandsOf(scene.kit.rings.graphics)).toEqual([]);
  });

  it("sweeps no ring where motion isn't welcome, where the fur's lift is its still form", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    shell.field.events.addStep(MIDDLE.x, MIDDLE.y, 2, false);

    run.advance(48, 16);

    expect(bandsOf(scene.kit.rings.graphics)).toEqual([]);
  });
});

describe("a fuzzball caught", () => {
  /** Returns the soft ring's bands a scene fills, each where it lies and in its color. */
  function softRingIn(
    scene: BeltScene,
  ): readonly Pick<Band, "x" | "y" | "color">[] {
    return bandsOf(scene.kit.rings.graphics).map(({ x, y, color }) => ({
      x,
      y,
      color,
    }));
  }

  it.each([
    ["joins the line", "joined"],
    ["is caught again", "recaught"],
    ["goes straight home", "home"],
  ] as const)(
    "opens a soft ring where one caught %s, its soft outside under its line, in the accent's energy",
    async (_, kind) => {
      const { shell, run, scene } = await startBoard();
      shell.field.events.addPilot(kind, 30, 20, 3, shell.field.crew);

      run.advance(48, 16);

      const at = rounded(onCanvas(metricsOf(shell), 30, 20));
      const { halo, body } = energyOf(ART_PALETTE.accent, ART_PALETTE);
      expect(softRingIn(scene)).toEqual([
        { ...at, color: halo },
        { ...at, color: body },
      ]);
    },
  );

  it("opens it from a stray's bubble's rim, wider as it goes, fading", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addPilot("joined", 30, 20, 3, shell.field.crew);
    run.advance(32, 16);
    const [first] = bandsOf(scene.kit.rings.graphics);

    run.advance(64, 16);

    const [soft] = bandsOf(scene.kit.rings.graphics);
    const { unit } = metricsOf(shell);
    expect({
      outside: (first?.radius ?? 0) > RESCUE_RING.from * unit,
      spreads: (soft?.radius ?? 0) > (first?.radius ?? Infinity),
      fades: (soft?.alpha ?? 1) < (first?.alpha ?? 0),
      within:
        (soft?.radius ?? Infinity) <
        (RESCUE_RING.from + RESCUE_RING.opens) * unit,
    }).toEqual({ outside: true, spreads: true, fades: true, within: true });
  });

  it("opens its ring on both sides of an edge it reaches across", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addPilot("joined", 1, MIDDLE.y, 3, shell.field.crew);

    run.advance(48, 16);

    const across = rounded(onCanvas(metricsOf(shell), 1, MIDDLE.y));
    const past = rounded(
      onCanvas(metricsOf(shell), 1 + PICTURE_TORUS.width, MIDDLE.y),
    );
    expect(softRingIn(scene).map(({ x, y }) => ({ x, y }))).toEqual([
      across,
      across,
      past,
      past,
    ]);
  });

  it("puts its ring away once its time is over", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addPilot("joined", 30, 20, 3, shell.field.crew);

    run.advance(RESCUE_MS + 32, 16);

    expect(bandsOf(scene.kit.rings.graphics)).toEqual([]);
  });

  it("opens no ring and springs nothing where motion isn't welcome, where the line and the bar tell it", async () => {
    const { shell, run, scene } = await startBoard((board) => {
      withShip(board);
      stillness(board);
    });
    const ship = shipOf(shell.field);
    shell.field.events.addPilot("joined", ship.x, ship.y, 3, shell.field.crew);

    run.advance(48, 16);

    expect({
      rings: bandsOf(scene.kit.rings.graphics).length,
      lines: linesOf(scene.kit.tow.line).length,
    }).toEqual({ rings: 0, lines: 2 });
  });
});
