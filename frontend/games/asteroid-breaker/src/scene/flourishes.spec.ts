import type { SceneRun } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import {
  type FakeShell,
  MIDDLE,
  objectsHeldBy,
  scrolledBy,
  startBoard,
  stepping,
  stillness,
  withShip,
} from "../testing/belt_board";
import {
  KEEPER,
  fieldFrom,
  placeRock,
  placeStray,
  shipOf,
} from "../testing/field_picture";
import { eyesFrame } from "../view/art/ship/pilot_art";
import {
  BOULDER_HOLD_MS,
  KICK_MS,
  SHAKE_MS,
  SLOW_MS,
} from "../view/effects/flourishes/timing";
import type { BeltScene } from "./belt_scene";
import { MOST_SHARDS_FLYING } from "./painters/flourishes/debris_painter";
import { MOST_EXHAUST } from "./painters/ship/exhaust_painter";
import {
  NOTHING_PLAYING,
  keeperOf,
  logBoulderBreak,
  logBreak,
  logShipLost,
  overTime,
  playingIn,
  pointsShown,
} from "./testing/flourish_helpers";

/** Logs one of every event that plays a flourish on a shell's field, the keeper's. */
function logEveryFlourish(shell: FakeShell): void {
  const { events } = shell.field;
  const rock = keeperOf(shell.field);
  const boulder = placeRock(shell.field, "boulder", 10, 10, "boulder");
  events.addBreak(rock, 1, 1, 0);
  events.addBreak(boulder, 1, 0, 1);
  events.addRock("hit", rock);
  events.addRock("blast", rock, 6);
  events.addDash(MIDDLE.x, MIDDLE.y, 0);
  events.addStep(MIDDLE.x, MIDDLE.y, 2, false);
  events.addPilot("joined", MIDDLE.x, MIDDLE.y, 3, shell.field.crew);
  logShipLost(shell);
  events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
  events.add("cleared", MIDDLE.x, MIDDLE.y);
}

describe("the events", () => {
  it("plays each event once, as it is logged", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);

    run.advance(48);

    expect(pointsShown(scene)).toHaveLength(1);
  });

  it("plays a new field's from its first, stopping what the last set off", async () => {
    const { shell, run, scene } = await startBoard();
    logEveryFlourish(shell);
    run.advance(16);
    shell.field = fieldFrom(KEEPER);
    shell.field.events.addScore(10, 10, 80, 1);

    run.advance(BOULDER_HOLD_MS + 32, 16);

    expect({
      ...playingIn(scene, shell),
      points: pointsShown(scene),
    }).toEqual({ ...NOTHING_PLAYING, points: ["+80"] });
  });

  it("plays nothing that moves where motion isn't welcome, but shows the points and the still marks, a blast's and a dash's", async () => {
    const { shell, run, scene } = await startBoard((board) => {
      withShip(board);
      stillness(board);
    });
    logEveryFlourish(shell);

    run.advance(48);

    // The blast's still ring, about the keeper in the field's corner, is
    // drawn on each side of both edges; the dash's start keeps a still
    // ring, in the middle.
    expect({
      ...playingIn(scene, shell),
      points: pointsShown(scene).length,
    }).toEqual({ ...NOTHING_PLAYING, blasts: 4, rings: 1, points: 1 });
  });

  it("makes every particle as the scene starts, and none as they play", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).held.thrust = 1;
    const { shards } = scene.kit.debris;
    const { specks } = scene.kit.exhaust;
    const before = [shards.getParticleCount(), specks.getParticleCount()];

    for (let i = 0; i < 20; i++) {
      logEveryFlourish(shell);
      run.advance(16);
    }

    expect({
      before,
      after: [shards.getParticleCount(), specks.getParticleCount()],
    }).toEqual({
      before: [MOST_SHARDS_FLYING, MOST_EXHAUST],
      after: [MOST_SHARDS_FLYING, MOST_EXHAUST],
    });
  });

  it("makes no game object as they play", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    shipOf(shell.field).held.thrust = 1;
    const before = objectsHeldBy(scene);

    for (let i = 0; i < 20; i++) {
      logEveryFlourish(shell);
      run.advance(16);
    }

    expect(objectsHeldBy(scene)).toBe(before);
  });
});

describe("field kick and shake", () => {
  it("kicks the field the way the blow came as a large rock breaks", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addBreak(keeperOf(shell.field), 1, 0, -1);

    run.advance(16);

    // The field moves the blow's way, so its camera scrolls the other.
    const { x, y } = scrolledBy(scene, shell);
    expect({ across: x, against: y > 0 }).toEqual({ across: 0, against: true });
  });

  it("settles the field once its kick is over", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addBreak(keeperOf(shell.field), 1, 1, 0);

    run.advance(KICK_MS + 32);

    expect(scrolledBy(scene, shell)).toEqual({ x: 0, y: 0 });
  });

  it("kicks nothing as a small rock breaks", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "small", MIDDLE.x, MIDDLE.y);
    logBreak(shell, rock, 1, 0);

    run.advance(16);

    expect(scrolledBy(scene, shell)).toEqual({ x: 0, y: 0 });
  });

  it("holds the field still, unkicked, for a boulder's first beat", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);

    const scrolls = overTime(run, BOULDER_HOLD_MS - 16, 16, () =>
      scrolledBy(scene, shell),
    );

    expect(scrolls.filter(({ x, y }) => x !== 0 || y !== 0)).toEqual([]);
  });

  it("shakes the field along a boulder's blow, both ways, once its first beat is past", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);
    run.advance(BOULDER_HOLD_MS, 16);

    const scrolls = overTime(run, SHAKE_MS - BOULDER_HOLD_MS, 16, () =>
      scrolledBy(scene, shell),
    );

    // The blow came straight down, so the field shakes up and down alone.
    expect({
      across: scrolls.filter(({ x }) => x !== 0),
      down: scrolls.some(({ y }) => y > 0),
      up: scrolls.some(({ y }) => y < 0),
    }).toEqual({ across: [], down: true, up: true });
  });

  it("rests the field within 0.3 s of a boulder's blow", async () => {
    const { shell, run, scene } = await startBoard();
    logBoulderBreak(shell);
    run.advance(16);

    run.advance(SHAKE_MS, 16);

    expect(scrolledBy(scene, shell)).toEqual({ x: 0, y: 0 });
  });
});

describe("the wave's slow", () => {
  /**
   * Returns how far a wave's last points have risen a while after they are
   * scored, the wave cleared or not, and its sector's last or not.
   */
  async function risen(cleared: boolean, endsSector: boolean): Promise<number> {
    const { shell, run, scene } = await startBoard((board) => {
      board.endsSector = endsSector;
    });
    shell.field.events.addScore(MIDDLE.x, MIDDLE.y, 40, 1);
    if (cleared) shell.field.events.add("cleared", MIDDLE.x, MIDDLE.y);
    run.advance(16);
    const [points] = scene.kit.points.scored.all;
    const scored = points?.image.y ?? 0;
    run.advance(SLOW_MS - 50, 16);
    return scored - (points?.image.y ?? 0);
  }

  it("slows the flourishes to a third for a moment at a sector's last rock, its last points rising at a third of their pace", async () => {
    const slowed = await risen(true, true);
    const paced = await risen(false, true);

    expect(slowed / paced).toBeCloseTo(1 / 3, 2);
  });

  it("keeps the flourishes' pace at any other wave's last rock, its last points rising at theirs", async () => {
    const cleared = await risen(true, false);
    const paced = await risen(false, false);

    expect(cleared / paced).toBeCloseTo(1, 2);
  });
});

describe("the pilots' eyes", () => {
  /** Returns the frames a pilot's eyes are drawn in over a few seconds' frames of a field that steps. */
  function facesOver(
    run: SceneRun<BeltScene>,
    eyes: GameObjects.Image | undefined,
  ): ReadonlySet<string | undefined> {
    return new Set(overTime(run, 4200, 20, () => eyes?.frame.name));
  }

  it("blink every few seconds at the controls where motion is welcome", async () => {
    const { run, scene } = await startBoard((board) => {
      withShip(board);
      stepping(board);
    });

    const seen = facesOver(run, scene.kit.ship.eyes.images[0]);

    expect(seen).toEqual(
      new Set([eyesFrame("pod", "rest"), eyesFrame("pod", "blink")]),
    );
  });

  it("blink adrift too", async () => {
    const { shell, run, scene } = await startBoard(stepping);
    placeStray(shell.field, MIDDLE.x, MIDDLE.y);

    const seen = facesOver(run, scene.kit.strays.adrift.eyes);

    expect(seen).toEqual(
      new Set([eyesFrame("adrift", "plead"), eyesFrame("adrift", "blink")]),
    );
  });

  it("stay open where motion isn't welcome", async () => {
    const { run, scene } = await startBoard((board) => {
      withShip(board);
      stepping(board);
      stillness(board);
    });

    expect(facesOver(run, scene.kit.ship.eyes.images[0])).toEqual(
      new Set([eyesFrame("pod", "rest")]),
    );
  });
});
