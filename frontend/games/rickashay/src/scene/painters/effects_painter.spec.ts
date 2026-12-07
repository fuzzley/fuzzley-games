import { COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import { cellAt } from "@fz/brick-wall/rules/grid";
import { bakedScaleOf } from "@fz/brick-wall/scene/atlas";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import type { EventLog } from "@fz/core/event_log";
import { billionths, pointInBillionths } from "@fz/phaser/testing/pure";
import type { GameObjects } from "phaser";
import type { Wall } from "../../rules/catalog/kinds";
import type { FlightEvent } from "../../rules/flight/events";
import { FLIGHT_FIXTURES } from "../../testing/flight_fixtures";
import { EFFECT_FRAMES } from "../../view/art/effect_frames";
import { brickColor } from "../../view/colors/brick_colors";
import type { Flourish } from "../../view/effects/effects";
import {
  KICK_MS,
  PORTAL_MS,
  RAMP_FLASH_MS,
  SPARK_MS,
  STREAK,
} from "../../view/effects/timing";
import type { LoggedBeat, LoggedEvent } from "../../view/run_state";
import {
  type Board,
  type FakeShell,
  LIGHT,
  PLAIN,
  ballAt,
  beatLog,
  brickIn,
  eventLog,
  firstOf,
  logBeat,
  metricsAt,
  startBoard,
  turnAt,
} from "../testing/scene_harness";

/** The plain round's tough brick, in field row 5 and column 8, as a wall cell. */
const TOUGH = 8;

/** The ramp round's wall, with a ramp in field row 5 and column 4. */
const RAMPS = FLIGHT_FIXTURES.ramp.start.wall;

/** Returns a wall with the brick in a wall cell gone, as a brick broken leaves it. */
function withoutBrick(wall: Wall, cell: number): Wall {
  return {
    ...wall,
    bricks: wall.bricks.map((brick, at) => (at === cell ? null : brick)),
  };
}

/** Returns the images of a pool of bursts that show, where each does. */
function burstsShown(
  bursts: readonly { readonly image: GameObjects.Image }[],
): { x: number; y: number }[] {
  return bursts
    .filter(({ image }) => image.visible)
    .map(({ image }) => ({ x: image.x, y: image.y }));
}

/** Runs the scene with the view's logs of events and beats, which the specs write to. */
async function startPlaying(
  setUp: (shell: FakeShell) => void = () => undefined,
): Promise<
  Board & {
    events: EventLog<LoggedEvent>;
    beats: EventLog<LoggedBeat>;
  }
> {
  const events = eventLog();
  const beats = beatLog();
  const board = await startBoard((shell) => {
    shell.show({ events, beats });
    setUp(shell);
  });
  return { ...board, events, beats };
}

/** Logs an event to a log, calling for some flourishes and no sound. */
function logEvent(
  log: EventLog<LoggedEvent>,
  event: FlightEvent,
  ...flourishes: Flourish[]
): void {
  const record = log.next();
  record.event = event;
  record.effects = { flourishes, sounds: [] };
}

/** Logs the fuzzball turning off the ramp round's ramp, which flashes. */
function logRampFlash(events: EventLog<LoggedEvent>): void {
  logEvent(events, turnAt(3.75, 4.75, "brick"), {
    kind: "flash",
    cell: cellAt(RAMPS, 4, 5),
  });
}

/** Logs the fuzzball turning off the tough brick's plated face, which throws a spark. */
function logSpark(events: EventLog<LoggedEvent>): void {
  logEvent(events, turnAt(6.25, 4.75, "brick"));
  logEvent(
    events,
    { kind: "shielded", at: 1, cell: TOUGH, by: "plate" },
    { kind: "spark", cell: TOUGH },
  );
}

/** Logs the fuzzball passing from a portal in the corner cell to its twin in the tough brick's, each of which swirls. */
function logTeleport(events: EventLog<LoggedEvent>): void {
  logEvent(
    events,
    { kind: "teleport", at: 1, from: 0, to: 8 },
    { kind: "draw-in", cell: 0 },
    { kind: "let-out", cell: TOUGH },
  );
}

/** Logs the fuzzball turning off the floor and spending the floor bounce it held, which kicks its spring. */
function logKick(events: EventLog<LoggedEvent>): void {
  logEvent(events, turnAt(2, RADIUS));
  logEvent(events, { kind: "bounce-spent", at: 1, held: 0 }, { kind: "kick" });
}

describe("EffectsPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("swells a struck brick that holds, in its cell", async () => {
    const { scene, events, run } = await startPlaying();

    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 1, broke: false, rally: 1 },
      { kind: "swell", cell: TOUGH },
    );
    run.advance(16);

    expect(scene.wall.swellings.map(({ cell }) => cell)).toContain(
      5 * COLUMNS + 8,
    );
  });

  it("bursts a broken brick into shards of its color", async () => {
    const { scene, events, run } = await startPlaying();
    const brick = brickIn(PLAIN.start.wall, TOUGH);
    const tints = new Set<number>();

    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 2, broke: true, rally: 1 },
      { kind: "shards", cell: TOUGH },
    );
    run.advance(16);

    scene.effects.shards.forEachAlive((shard) => tints.add(shard.tint), null);
    expect([...tints]).toEqual([brickColor(brick, LIGHT)]);
  });

  it("flashes a ramp along its long face, across its cell", async () => {
    const { scene, events, run } = await startPlaying((shell) => {
      shell.show({ wall: RAMPS });
    });

    logRampFlash(events);
    run.advance(16);

    const shown = scene.effects.ramps.flashes.all.filter(
      ({ strip }) => strip.visible,
    );
    expect(
      shown.map(({ strip }) => ({
        x: strip.x,
        y: strip.y,
        angle: billionths(strip.rotation),
        color: strip.fillColor,
      })),
    ).toEqual([
      {
        ...toCanvas(metricsAt(), 4.5, 5.5),
        angle: billionths(Math.PI / 4),
        color: LIGHT.spark,
      },
    ]);
  });

  it("throws a spark from where a shielding face turned the fuzzball", async () => {
    const { scene, events, run } = await startPlaying();

    logSpark(events);
    run.advance(16);

    expect(burstsShown(scene.effects.sparks.all)).toEqual([
      toCanvas(metricsAt(), 6.25, 4.75),
    ]);
  });

  it("swirls a portal as it draws the fuzzball in, and its twin as it lets it out", async () => {
    const { scene, events, run } = await startPlaying();
    const metrics = metricsAt();

    logTeleport(events);
    run.advance(16);

    expect(burstsShown(scene.effects.swirls.all)).toEqual([
      toCanvas(metrics, 0.5, 5.5),
      toCanvas(metrics, 8.5, 5.5),
    ]);
  });

  it("shrinks the swirl drawing the fuzzball in from its widest, and spreads its twin's from nothing", async () => {
    const { scene, events, run } = await startPlaying();
    const metrics = metricsAt();

    logTeleport(events);
    run.advance(16);

    expect(
      scene.effects.swirls.all.slice(0, 2).map(({ image }) => image.scaleX),
    ).toEqual([metrics.unit / bakedScaleOf(metrics).unit, 0]);
  });

  it("spreads a ring from the fuzzball as its fur lifts", async () => {
    const { scene, shell, events, run } = await startPlaying();
    shell.show({ ball: ballAt(3, { y: 4, dx: 1, dy: 1, rally: 10 }) });

    logEvent(
      events,
      {
        kind: "strike",
        at: 1,
        cell: TOUGH,
        took: 1,
        broke: false,
        rally: 10,
      },
      { kind: "ring" },
    );
    run.advance(16);

    expect(burstsShown(scene.effects.rings.all)).toEqual([
      toCanvas(metricsAt(), 3, 4),
    ]);
  });

  it("kicks the spent floor bounce's spring, squashing it on its foot, and puffs where the fuzzball turned off the floor", async () => {
    const { scene, shell, events, run } = await startPlaying((each) => {
      each.show({ held: 1 });
    });
    const spring = firstOf(scene.springs.springs);
    const height = spring.displayHeight;
    shell.show({ held: 0 });

    logKick(events);
    run.advance(16);

    expect({
      squashed: spring.displayHeight < height,
      puffs: burstsShown(scene.effects.puffs.all),
    }).toEqual({ squashed: true, puffs: [toCanvas(metricsAt(), 2, RADIUS)] });
  });

  it("stands the kicked spring back at its height once its kick is over", async () => {
    const { scene, events, run } = await startPlaying((each) => {
      each.show({ held: 1 });
    });
    const spring = firstOf(scene.springs.springs);
    const height = spring.displayHeight;

    logKick(events);
    run.advance(16);
    run.advance(400);

    expect(spring.displayHeight).toBe(height);
  });

  it("streaks the fuzzball dashing home from its last strike, behind it, the way it flies", async () => {
    const { scene, shell, events, run } = await startPlaying();
    const ball = ballAt(3, { y: 4, dx: 0, dy: 2 });
    shell.show({ ball });

    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 1, broke: false, rally: 1 },
      { kind: "streak" },
    );
    run.advance(16);

    const { streak } = scene.balls;
    expect({
      shows: streak.visible,
      frame: streak.frame.name,
      ...pointInBillionths(streak),
      angle: billionths(streak.rotation),
    }).toEqual({
      shows: true,
      frame: EFFECT_FRAMES.streak,
      ...pointInBillionths(toCanvas(metricsAt(), 3, 4 - STREAK / 2)),
      angle: billionths(-Math.PI / 2),
    });
  });

  it("streaks a hot shot in its own color", async () => {
    const { scene, shell, events, run } = await startPlaying();
    shell.show({ ball: ballAt(3, { y: 4, dx: 1, dy: 2, hot: true }) });

    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 1, broke: false, rally: 1 },
      { kind: "streak" },
    );
    run.advance(16);

    expect(scene.balls.streak.frame.name).toBe(EFFECT_FRAMES.hotStreak);
  });

  it("ends the streak as the fuzzball lands", async () => {
    const { scene, shell, events, run } = await startPlaying((each) => {
      each.show({ ball: ballAt(3, { y: 4, dx: 1, dy: 2 }) });
    });
    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 1, broke: false, rally: 1 },
      { kind: "streak" },
    );
    run.advance(16);

    shell.show({ ball: ballAt(5) });
    run.advance(16);

    expect(scene.balls.streak.visible).toBe(false);
  });

  it.each<[string, Wall, (events: EventLog<LoggedEvent>) => void, number]>([
    ["a ramp's flash", RAMPS, logRampFlash, RAMP_FLASH_MS],
    ["a spark", PLAIN.start.wall, logSpark, SPARK_MS],
    ["a portal's swirls", PLAIN.start.wall, logTeleport, PORTAL_MS],
    ["a floor bounce's puff", PLAIN.start.wall, logKick, KICK_MS],
  ])("ends %s once its own time is over", async (_, wall, log, ms) => {
    const { scene, events, run } = await startPlaying((shell) => {
      shell.show({ wall });
    });

    log(events);
    run.advance(ms + 32, 16);

    expect({
      bursts: burstsShown([
        ...scene.effects.sparks.all,
        ...scene.effects.swirls.all,
        ...scene.effects.puffs.all,
      ]),
      ramps: scene.effects.ramps.flashes.all.filter(
        ({ strip }) => strip.visible,
      ),
    }).toEqual({ bursts: [], ramps: [] });
  });

  it("flashes the jump line and flares the waiting fuzzball into a hot shot as the wall jumps", async () => {
    const { scene, beats, run } = await startPlaying();
    run.advance(16);
    const scale = scene.balls.body.scaleX;

    logBeat(beats, "jump");
    run.advance(16);

    expect({
      flash: scene.effects.flash.visible,
      flared: scene.balls.body.scaleX < scale,
    }).toEqual({ flash: true, flared: true });
  });

  it("shakes the field as a level is lost", async () => {
    const { scene, beats, run } = await startPlaying();
    const camera = scene.cameras.main;
    const rest = { x: camera.x, y: camera.y };

    logBeat(beats, "lost");
    run.advance(16);
    run.advance(16);

    expect({ x: camera.x, y: camera.y }).not.toEqual(rest);
  });

  it("plays nothing for a hatch's dip, the hatches' swing or a lock's slide, as the painter moves no brick it bakes", async () => {
    const { scene, events, run } = await startPlaying();

    logEvent(
      events,
      { kind: "hold", at: 1, cell: TOUGH, left: 2 },
      {
        kind: "dip",
        cell: TOUGH,
      },
    );
    logEvent(events, { kind: "hatches-open", at: 1 }, { kind: "swing" });
    logEvent(events, { kind: "bolt", at: 1, drawn: 1 }, { kind: "slide" });
    run.advance(16);

    expect({
      bursts: burstsShown([
        ...scene.effects.sparks.all,
        ...scene.effects.swirls.all,
        ...scene.effects.puffs.all,
        ...scene.effects.rings.all,
      ]),
      swelling: scene.wall.swellings.filter(({ cell }) => cell >= 0),
      shards: scene.effects.shards.getAliveParticleCount(),
      ramps: scene.effects.ramps.flashes.all.filter(
        ({ strip }) => strip.visible,
      ),
    }).toEqual({ bursts: [], swelling: [], shards: 0, ramps: [] });
  });

  it("plays no flourish where motion isn't welcome", async () => {
    const { scene, events, run } = await startPlaying((each) => {
      each.welcomesMotion = false;
    });

    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 2, broke: true, rally: 1 },
      { kind: "shards", cell: TOUGH },
    );
    run.advance(16);

    expect(scene.effects.shards.getAliveParticleCount()).toBe(0);
  });

  it("swirls a portal it draws the fuzzball into in its first frame, before it has drawn a wall, where the wall the frame began on stands it", async () => {
    const events = eventLog();

    const { scene } = await startBoard((shell) => {
      shell.show({ events });
      shell.inFirstTick = () => {
        logTeleport(events);
      };
    });

    const metrics = metricsAt();
    expect(burstsShown(scene.effects.swirls.all)).toEqual([
      toCanvas(metrics, 0.5, 5.5),
      toCanvas(metrics, 8.5, 5.5),
    ]);
  });

  it("bursts a brick broken in its first frame, before it has drawn a wall, into shards of its color, though the view's wall has lost it", async () => {
    const events = eventLog();
    const brick = brickIn(PLAIN.start.wall, TOUGH);
    const tints = new Set<number>();

    const { scene } = await startBoard((shell) => {
      shell.show({ events });
      shell.inFirstTick = () => {
        logEvent(
          events,
          {
            kind: "strike",
            at: 1,
            cell: TOUGH,
            took: 2,
            broke: true,
            rally: 1,
          },
          { kind: "shards", cell: TOUGH },
        );
        shell.show({ wall: withoutBrick(PLAIN.start.wall, TOUGH) });
      };
    });

    scene.effects.shards.forEachAlive((shard) => tints.add(shard.tint), null);
    expect([...tints]).toEqual([brickColor(brick, LIGHT)]);
  });

  it("flashes a ramp of a wall the shell showed since the last frame, as a level begun afresh between frames shows one", async () => {
    const { scene, events, run, shell } = await startPlaying();

    shell.show({ wall: RAMPS });
    logRampFlash(events);
    run.advance(16);

    expect(
      scene.effects.ramps.flashes.all.filter(({ strip }) => strip.visible),
    ).toHaveLength(1);
  });

  it("bursts no shards of a brick broken before the frame began, as a bug report's round flown on to its moment between frames leaves it", async () => {
    const { scene, events, run, shell } = await startPlaying();

    shell.show({ wall: withoutBrick(PLAIN.start.wall, TOUGH) });
    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 2, broke: true, rally: 1 },
      { kind: "shards", cell: TOUGH },
    );
    run.advance(16);

    expect(scene.effects.shards.getAliveParticleCount()).toBe(0);
  });

  it("flashes no ramp sunk as the wall came down to the floor, as a bug report's round flown to its end between frames leaves it", async () => {
    const { scene, events, run, shell } = await startPlaying((each) => {
      each.show({ wall: RAMPS });
    });
    const sunk: Wall = {
      ...withoutBrick(RAMPS, cellAt(RAMPS, 4, 5)),
      lowestRow: RAMPS.lowestRow - 5,
    };

    shell.show({ wall: sunk });
    logRampFlash(events);
    run.advance(16);

    expect(
      scene.effects.ramps.flashes.all.filter(({ strip }) => strip.visible),
    ).toHaveLength(0);
  });

  it("leaves unplayed what the view's log held before the scene met it", async () => {
    const events = eventLog();
    logEvent(
      events,
      { kind: "strike", at: 1, cell: TOUGH, took: 2, broke: true, rally: 1 },
      { kind: "shards", cell: TOUGH },
    );
    const { scene, run } = await startBoard((shell) => {
      shell.show({ events });
    });

    run.advance(16);

    expect(scene.effects.shards.getAliveParticleCount()).toBe(0);
  });
});
