import type { Turns } from "@fz/core/turns";
import type { SceneRun } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import { hitBrick } from "../../rules/bricks/bricks";
import { cellIndex, cellMiddleX, cellMiddleY } from "../../rules/grid";
import type { Ball } from "../../rules/paddle/balls";
import { stepsIn } from "../../rules/stepper";
import { BRICKS_TOP, PADDLE_TOP, SLIDER_BEAT_MS } from "../../rules/tuning";
import {
  brickAt,
  eventsOf,
  fieldFrom,
  playWithoutBall,
  stepTimes,
  throwBall,
} from "../../testing/field_picture";
import { DROP_IN_MS } from "../../view/effects/timing";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import type { BricksScene } from "../bricks_scene";
import type { Burst, Fade } from "../painters/effects_painter";
import {
  type Board,
  type FakeShell,
  ROWS_DRAWN,
  metricsAt,
  startBoard,
} from "./board";

/** Describes a shard alive, as a spec reads it. */
export interface Shard {
  readonly x: number;
  readonly y: number;
  /** How fast it falls. */
  readonly fall: number;
  readonly tint: number;
  readonly alpha: number;
  /** How much of its time is done, from 0 to 1, as its tint was last set. */
  readonly done: number;
}

/** Returns each shard alive, the oldest first, as Phaser keeps them in no such order. */
export function shardsOf(scene: BricksScene): readonly Shard[] {
  const shards: Shard[] = [];
  scene.effects.shards.forEachAlive(
    ({ x, y, velocityY, tint, alpha, lifeT }) => {
      shards.push({ x, y, fall: velocityY, tint, alpha, done: lifeT });
    },
    null,
  );
  return shards.sort((a, b) => b.done - a.done);
}

/**
 * Moves a ball from where it is across to a place, drawing it at each of a
 * number of frames along the way, a frame's time apart.
 */
export function moveAcross(
  run: SceneRun<BricksScene>,
  ball: Ball,
  to: number,
  frames: number,
  frameMs: number,
): void {
  const from = ball.x;
  for (let frame = 1; frame <= frames; frame++) {
    ball.x = from + ((to - from) * frame) / frames;
    ball.lastX = ball.x;
    run.advance(frameMs, frameMs);
  }
}

/** Returns the eyes of each lost ball's fade, shown or not. */
export function fadingEyes(fades: Turns<Fade>): GameObjects.Image[] {
  return fades.all.map(({ eyes }) => eyes);
}

/** Describes an opening gate, as a spec reads it. */
export interface OpeningGate {
  readonly x: number;
  readonly y: number;
  readonly frame: string;
  /** How tall it stands, as a share of its height. */
  readonly height: number;
  readonly alpha: number;
  /** How much of its time is done, from 0 to 1, as it was last moved on. */
  readonly done: number;
}

/** Returns each gate opening, left to right. */
export function openingGates(scene: BricksScene): readonly OpeningGate[] {
  const gates: OpeningGate[] = [];
  scene.effects.gates.forEachAlive(({ x, y, frame, scaleY, alpha, lifeT }) => {
    gates.push({
      x,
      y,
      frame: frame?.name ?? "",
      height: scaleY,
      alpha,
      done: lifeT,
    });
  }, null);
  return gates.sort((a, b) => a.x - b.x);
}

/**
 * A key, a gate either side of an empty column, and a plain brick under the
 * key, which keeps the level in play once the key breaks, so the rules
 * record the gates' opening.
 */
export const GATED: readonly string[] = ["k=.=", "o"];

/** Breaks a shell's key, the last, which opens its gates. */
export function openGates(shell: FakeShell): void {
  hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
}

/** Returns the dots of the first ball's tail that show, nearest first. */
export function tailDotsOf(scene: BricksScene): GameObjects.Image[] {
  return (scene.tails.byBall[0]?.dots ?? []).filter((dot) => dot.visible);
}

/**
 * Starts a board whose first ball flies across the field from 2 to 14 at
 * height 20, half a unit a frame, the field in a streak so long.
 */
export async function flyAcross(
  streak: number,
  setUp?: (shell: FakeShell) => void,
): Promise<Board> {
  const board = await startBoard(setUp);
  const ball = throwBall(board.shell.field, 2, 20, 90);
  board.shell.field.streak = streak;
  moveAcross(board.run, ball, 14, 24, 16);
  return board;
}

/** Returns every count the streak's painter writes: each step's, then the mark's. */
export function countsOf(scene: BricksScene): GameObjects.Text[] {
  return [...scene.streak.counts.values(), scene.streak.markCount];
}

/** Returns the count of a streak's step, or of its mark, that shows, if one does. */
export function countShown(scene: BricksScene): GameObjects.Text | undefined {
  return countsOf(scene).find((count) => count.visible);
}

/** Returns what sets a shell's field up with a mark, the streak its third star asks for. */
export function markedAt(mark: number): (shell: FakeShell) => void {
  return (shell) => {
    shell.field = fieldFrom(ROWS_DRAWN, { mark });
  };
}

/**
 * Starts a board with a ball in flight at (6, 12) and the field's streak one
 * short of a length, then breaks the plain brick there, taking the streak to
 * it.
 */
export async function stepTo(
  streak: number,
  setUp?: (shell: FakeShell) => void,
): Promise<Board> {
  const board = await startBoard(setUp);
  const { field } = board.shell;
  throwBall(field, 6, 12, 0);
  field.streak = streak - 1;
  hitBrick(field, brickAt(field, 0, 0), 6, 12);
  board.run.advance(16);
  return board;
}

/** Breaks both of the spec's field's bricks, the last as the streak's second, which clears its level as the rules do. */
export function clearLevel(shell: FakeShell): void {
  hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
  hitBrick(
    shell.field,
    brickAt(shell.field, 1, 0),
    3,
    BRICKS_TOP + 1,
    "breaks",
  );
}

/**
 * Starts a board and has a ball fall onto the paddle's middle, stepped by
 * the rules till they record its meeting, then draws the frame that plays
 * it.
 */
export async function meetPaddle(
  setUp?: (shell: FakeShell) => void,
): Promise<Board> {
  const board = await startBoard(setUp);
  const { field } = board.shell;
  throwBall(field, field.paddle.x, PADDLE_TOP - 1, 180);
  stepTimes(field, 12);
  if (!eventsOf(field).includes("paddle")) {
    throw new Error("The ball never met the paddle.");
  }
  board.run.advance(16);
  return board;
}

/** The cell of the bumper {@link turnOffBumper} turns a ball off. */
export const BUMPER = cellIndex(6, 5);

/**
 * Starts a board and has a ball rise into a bumper, stepped by the rules
 * till they record its turn, then draws the frame that plays it.
 */
export async function turnOffBumper(): Promise<Board> {
  const board = await startBoard((shell) => {
    shell.showField(["o", "", "", "", "", "......O"]);
  });
  const { field } = board.shell;
  throwBall(field, cellMiddleX(BUMPER), 10, 0);
  stepTimes(field, 15);
  if (!eventsOf(field).includes("bumped")) {
    throw new Error("The ball never met the bumper.");
  }
  board.run.advance(16);
  return board;
}

/** Sets a shell's paddle up to catch the balls it meets. */
export function catching(shell: FakeShell): void {
  shell.field.mode = "catch";
}

/**
 * Returns how far above its place on the field a cell's brick is drawn, in
 * field units, on the spec's canvas or a layout given.
 */
export function heightAbove(
  scene: BricksScene,
  cell: number,
  metrics = metricsAt(),
): number {
  const y = scene.bricks.images[cell]?.y ?? NaN;
  return (toCanvasY(metrics, cellMiddleY(cell)) - y) / metrics.unit;
}

/** Returns how far left of its place a cell's brick is drawn, in field units. */
export function leftOfPlace(scene: BricksScene, cell: number): number {
  const metrics = metricsAt();
  const x = scene.bricks.images[cell]?.x ?? NaN;
  return (toCanvasX(metrics, cellMiddleX(cell)) - x) / metrics.unit;
}

/**
 * Runs the scene on a slider, landed, and steps the field to its beat, at
 * which the slider steps a cell right; the scene has drawn no frame since.
 */
export async function stepSlider(
  setUp: (shell: FakeShell) => void = () => undefined,
): Promise<Board> {
  const board = await startBoard((shell) => {
    setUp(shell);
    shell.showField([">"]);
  });
  board.run.advance(DROP_IN_MS);
  stepTimes(playWithoutBall(board.shell.field), stepsIn(SLIDER_BEAT_MS));
  return board;
}

/** Returns how an image is scaled, across and down. */
export function scaleOf(
  image: GameObjects.Image | undefined,
): readonly number[] {
  return [image?.scaleX ?? NaN, image?.scaleY ?? NaN];
}

/** Returns the images of a flourish's records, as the effects painter plays them. */
export function imagesOf(bursts: Turns<Burst>): GameObjects.Image[] {
  return bursts.all.map(({ image }) => image);
}
