// Shared headless Phaser harness for Rickashay's scene specs: a fake shell
// implementing `RickashaySceneOptions`, palette and layout defaults, and
// small pool/log readers shared across `rickashay_scene*.spec.ts` and
// `painters/*.spec.ts`.

import { RADIUS } from "@fz/brick-wall/rules/field";
import { ART_ROLES } from "@fz/brick-wall/testing/art_frames";
import { marginInsets } from "@fz/brick-wall/testing/canvases";
import type {
  PointerAiming,
  PointerRelease,
} from "@fz/brick-wall/view/aim_settings";
import type { AimFrame } from "@fz/brick-wall/view/aiming";
import {
  type FieldMetrics,
  type FieldShape,
  fieldMetrics,
  fieldShape,
} from "@fz/brick-wall/view/field_metrics";
import { EventLog, type EventLogView } from "@fz/core/event_log";
import type { Insets } from "@fz/phaser/insets";
import {
  type BakeCommand,
  type SceneRun,
  recordBakes,
  runKeyedScene,
} from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { GameObjects, Textures } from "phaser";
import type { Brick, Wall } from "../../rules/catalog/kinds";
import type { FlightEvent } from "../../rules/flight/events";
import { FLIGHT_RULES, type FlightRules } from "../../rules/tuning";
import { ART_PALETTE } from "../../testing/art_frames";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../../testing/flight_fixtures";
import type { Pictures } from "../../view/art/pictures";
import { type WallPalette, wallPalette } from "../../view/colors/palette";
import { QUIET } from "../../view/effects/effects";
import type { GuideFlight } from "../../view/field/guide";
import { FLIGHT_PACE } from "../../view/play/pace";
import { RoundPlay } from "../../view/play/round_play";
import type {
  BallView,
  Beat,
  LoggedBeat,
  LoggedEvent,
  RoundView,
} from "../../view/run_state";
import type { FieldCommand } from "../../view/steering/controls";
import {
  type RickashayScene,
  type RickashaySceneOptions,
  makeRickashayScene,
} from "../rickashay_scene";

/** The light palette the specs draw in, the art's specs'. */
export const LIGHT = ART_PALETTE;

/** A dark palette, the art's roles but for its field and its text, swapped. */
export const DARK = wallPalette(
  {
    ...ART_ROLES,
    field: "#1c2329",
    fieldText: "#eceff1",
  },
  "dark",
);

/** The margin the board keeps around the field, a compact screen's, which the frame lies in. */
export const INSETS = marginInsets(12);

/** The canvas the specs run on, in CSS pixels, unless one says otherwise. */
const CANVAS = { width: 400, height: 400 } as const;

/** A round whose plain shot wears a tough brick on a wall 11 deep, its lowest row in row 5. */
export const PLAIN = FLIGHT_FIXTURES.plain;

/** A log of no events, as the scene reads none yet. */
const NO_EVENTS: EventLogView<LoggedEvent> = {
  latest: 0,
  forEachSince: () => undefined,
};

/** A log of no beats, as the scene reads none yet. */
const NO_BEATS: EventLogView<LoggedBeat> = {
  latest: 0,
  forEachSince: () => undefined,
};

/** Returns a fuzzball waiting on the floor at an x, or as given. */
export function ballAt(x: number, changes: Partial<BallView> = {}): BallView {
  return {
    x,
    y: RADIUS,
    dx: 0,
    dy: 0,
    rally: 0,
    fur: 0,
    hot: false,
    home: false,
    ...changes,
  };
}

/** Returns the round as the view draws it, its fuzzball waiting in the middle of the floor and its wall standing still. */
export function viewOf(wall: Wall): RoundView {
  return {
    ball: ballAt(4.5),
    wall,
    wallDrop: 1,
    rowsDown: 0,
    held: 0,
    holdsLeft: FLIGHT_RULES.hatchHolds,
    boltsDrawn: 0,
    events: NO_EVENTS,
    beats: NO_BEATS,
  };
}

/** Returns the shape the shell works out for a canvas of some CSS pixels, inside the board's margin. */
function shapeAt(width: number, height: number): FieldShape {
  return fieldShape(viewport(width, height, 1, INSETS));
}

/** Returns where the field lies on a canvas of some CSS pixels, in the shape the shell works out for it. */
export function metricsAt(
  width: number = CANVAS.width,
  height: number = CANVAS.height,
): FieldMetrics {
  return fieldMetrics(
    viewport(width, height, 1, INSETS),
    shapeAt(width, height),
  );
}

/** Plays the shell's part, keeping what the scene tells it. */
export class FakeShell implements RickashaySceneOptions {
  round: RoundView = viewOf(PLAIN.start.wall);
  aimingSet: PointerAiming = "pointAndHold";
  releaseSet: PointerRelease = "onLetGo";
  colors: WallPalette = LIGHT;
  fieldShape: FieldShape = shapeAt(CANVAS.width, CANVAS.height);
  flightRules: FlightRules = FLIGHT_RULES;
  /** The flight the guide shows, or null where none shows. */
  guideFlight: GuideFlight | null = null;
  welcomesMotion = true;
  wantsSound = true;
  /** The level's play, once a case aims a fixture's round, whose view is drawn in place of {@link round} and which each tick plays on. */
  play: RoundPlay | null = null;
  /** The chrome the board declares over the canvas, the margin it keeps around the field. */
  chrome: Insets = INSETS;
  readonly ticks: number[] = [];
  /** The aim handed over with each tick. */
  readonly aims: Readonly<AimFrame>[] = [];
  readonly layouts: FieldMetrics[] = [];
  readonly commands: FieldCommand[] = [];
  /** Runs in the first tick alone, before the play plays on, as a shell's does whose first tick reaches a flight's moments, a shot let fly as the scene starts. */
  inFirstTick: () => void = () => undefined;

  readonly tick = (deltaMs: number, aim: Readonly<AimFrame>): void => {
    this.inFirstTick();
    this.inFirstTick = () => undefined;
    this.ticks.push(deltaMs);
    // The steering hands the same record each frame, so a copy is kept.
    this.aims.push({ ...aim });
    this.play?.advance(deltaMs, {
      pace: FLIGHT_PACE,
      speed: "normal",
      fast: false,
      motion: this.welcomesMotion,
      paused: false,
    });
  };
  readonly view = (): RoundView => this.play?.view ?? this.round;
  readonly pointerAiming = (): PointerAiming => this.aimingSet;
  readonly pointerRelease = (): PointerRelease => this.releaseSet;
  readonly palette = (): WallPalette => this.colors;
  readonly shape = (): FieldShape => this.fieldShape;
  readonly rules = (): FlightRules => this.flightRules;
  readonly guide = (): GuideFlight | null => this.guideFlight;
  readonly motion = (): boolean => this.welcomesMotion;
  readonly sound = (): boolean => this.wantsSound;
  readonly onLayout = (metrics: FieldMetrics): void => {
    this.layouts.push(metrics);
  };
  readonly command = (command: FieldCommand): void => {
    this.commands.push(command);
  };
  /** The pictures of the kinds the atlas handed over at each bake. */
  readonly pictures: (() => Pictures)[] = [];
  readonly onPictures = (pictures: () => Pictures): void => {
    this.pictures.push(pictures);
  };

  /** Aims a fixture's round, played from then on as the game plays it. */
  aim(fixture: FlightFixture): RoundPlay {
    this.play = new RoundPlay(fixture.start, this.flightRules);
    return this.play;
  }

  /** Shows the round with some of what the view draws changed. */
  show(changes: Partial<RoundView>): void {
    this.round = { ...this.round, ...changes };
  }

  /** Returns the aim the shell was last handed. */
  lastAim(): Readonly<AimFrame> | undefined {
    return this.aims.at(-1);
  }
}

/** Holds the running scene, its fake shell, headless runner, and bake recorder. */
export interface Board {
  readonly shell: FakeShell;
  readonly run: SceneRun<RickashayScene>;
  readonly scene: RickashayScene;
  /** Reads, in order, what a bake of a key was handed since the board started. */
  readonly bakedFromStart: (key: string) => BakeCommand[];
}

/**
 * Runs the scene for a shell, on a canvas of some CSS pixels, its first
 * frame drawn, till the case that runs it finishes.
 */
export async function startBoard(
  setUp: (shell: FakeShell) => void = () => undefined,
  canvas: { readonly width: number; readonly height: number } = CANVAS,
): Promise<Board> {
  // What the wall's bake shows is read from what it was handed from the
  // start, as a headless game draws no pixels.
  const bakedFromStart = recordBakes(Textures.DynamicTexture.prototype);
  const shell = new FakeShell();
  shell.fieldShape = shapeAt(canvas.width, canvas.height);
  setUp(shell);
  const make = makeRickashayScene(shell);
  const { run } = await runKeyedScene(
    (surroundings) => make({ ...surroundings, insets: () => shell.chrome }),
    canvas,
  );
  run.advance(16);
  return { shell, run, scene: run.scene, bakedFromStart };
}

/** Resizes the canvas, the shell working the shape out for it as it does between rounds, and draws a frame. */
export function resizeTo(board: Board, width: number, height: number): void {
  board.run.game.scale.resize(width, height);
  board.shell.fieldShape = shapeAt(width, height);
  board.run.advance(16);
}

/** Returns where an object stands among those of the layer it is in, back to front. */
export function placeAmong(object: GameObjects.GameObject): number {
  expect(object.displayList).toBeTruthy();
  return (
    object.displayList as NonNullable<GameObjects.GameObject["displayList"]>
  ).getIndex(object);
}

/** Returns where the layer an object is in stands among the scene's layers, back to front. */
export function layerPlaceOf(
  scene: RickashayScene,
  object: GameObjects.GameObject,
): number {
  expect(object.displayList).toBeInstanceOf(GameObjects.Layer);
  return scene.children.getIndex(object.displayList as GameObjects.Layer);
}

/** Returns where each image of a set shows, which it shows, and its frame. */
export function shownOf(
  images: readonly GameObjects.Image[],
): { frame: string; x: number; y: number }[] {
  return images
    .filter((image) => image.visible)
    .map((image) => ({ frame: image.frame.name, x: image.x, y: image.y }));
}

/** Returns the first of a pool, which a scene makes whole as it starts. */
export function firstOf<T>(pool: readonly T[]): T {
  expect(pool.length).toBeGreaterThan(0);
  return pool[0] as T;
}

/** Returns the brick a wall cell of a wall holds, which a case needs there. */
export function brickIn(wall: Wall, cell: number): Brick {
  const brick = wall.bricks[cell];
  expect(brick).toBeTruthy();
  return brick as Brick;
}

/** Returns a log of a flight's events as the view keeps one, empty. */
export function eventLog(): EventLog<LoggedEvent> {
  return new EventLog<LoggedEvent>(16, () => ({
    serial: 0,
    event: { kind: "land", at: 0, x: 0 },
    effects: QUIET,
  }));
}

/** Returns a log of a round's beats as the view keeps one, empty. */
export function beatLog(): EventLog<LoggedBeat> {
  return new EventLog<LoggedBeat>(16, () => ({ serial: 0, beat: "release" }));
}

/** Writes a beat to a log. */
export function logBeat(log: EventLog<LoggedBeat>, beat: Beat): void {
  log.next().beat = beat;
}

/** Returns a turn of a flight at a place, off the floor or as given. */
export function turnAt(
  x: number,
  y: number,
  off: "floor" | "brick" = "floor",
): FlightEvent {
  return { kind: "turn", at: 1, x, y, dx: 1, dy: 1, off, cells: [] };
}
