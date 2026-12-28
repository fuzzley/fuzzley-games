// Headless Phaser board harness shared by the scene and painter specs in
// src/scene/.

import { marginInsets } from "@fz/brick-wall/testing/canvases";
import type { PointerAiming } from "@fz/brick-wall/view/aim_settings";
import {
  type FieldMetrics,
  type FieldShape,
  fieldMetrics,
  fieldShape,
} from "@fz/brick-wall/view/field_metrics";
import { EventLog } from "@fz/core/event_log";
import type { Insets } from "@fz/phaser/insets";
import type { PixelRect } from "@fz/phaser/layout";
import {
  type BakeCommand,
  type SceneRun,
  commandsOf,
  recordBakes,
  runKeyedScene,
} from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { GameObjects, Textures } from "phaser";
import { onTestFinished, vi } from "vitest";
import type { FlightEvent } from "../../rules/flight/events";
import type { Guide } from "../../rules/flight/guide";
import type { Crew } from "../../rules/round/round";
import type { Boon } from "../../rules/shot";
import type { Wall } from "../../rules/wall/wall";
import { ART_PALETTE } from "../../testing/art_frames";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../../testing/flight_fixtures";
import type { WallPalette } from "../../view/colors/palette";
import type {
  Beat,
  EventEffects,
  Flourish,
  SoundName,
} from "../../view/effects/effects";
import {
  FLIGHT_PACE,
  type LoggedBeat,
  type LoggedEvent,
  RoundPlay,
  type RoundView,
} from "../../view/round_play";
import type { FieldCommand } from "../../view/steering/controls";
import type { Steer } from "../../view/steering/steering";
import type { Pictures } from "../../view/art/pictures";
import {
  type WallScene,
  type WallSceneOptions,
  makeWallScene,
} from "../wall_scene";

/** The light palette the specs draw in, the art's specs'. */
export const LIGHT = ART_PALETTE;

/** The margin the board keeps around the field, a compact screen's, which the frame lies in. */
export const INSETS = marginInsets(12);

/** The canvas the specs run on, in CSS pixels, unless one says otherwise. */
export const CANVAS = { width: 400, height: 400 } as const;

/** A round whose plain shot wears a tough brick on a wall 11 deep, its lowest row in row 5. */
export const PLAIN = FLIGHT_FIXTURES.plain;

/** The plain round's break of the brick at wall cell 0, as a flight might reach it. */
export const PLAIN_BREAK = {
  kind: "break",
  at: 1,
  cell: 0,
  brick: "brick",
  by: "fuzzball",
  streak: 1,
  points: 10,
} as const satisfies FlightEvent;

/** The player's fuzzball striking the plain round's tough brick, at wall cell 8. */
export const STRIKE_8 = {
  kind: "strike",
  at: 1,
  ball: 0,
  cell: 8,
  took: 1,
  left: 1,
  charge: 0,
  earthed: false,
} as const satisfies FlightEvent;

/** A landing, which a blank record of the log holds. */
export const LANDING = {
  kind: "land",
  at: 0,
  ball: 0,
  x: 4.5,
} as const satisfies FlightEvent;

/** What an event calls for that plays nothing. */
const QUIET: EventEffects = { flourishes: [], sound: null };

/** An event the round set by hand reaches, the flourishes it calls for and its sound, none unless given. */
export type ReachedEvent = readonly [
  event: FlightEvent,
  flourishes: readonly Flourish[],
  sound?: SoundName | null,
];

/** The part of a round view a spec sets by hand; the fake shell attaches its own event and beat logs. */
export type HandRound = Omit<RoundView, "events" | "beats">;

/** Returns the round as the view draws it, no fuzzball in the air, its wall eased down as far as given, coming down the rows given. */
function viewOf(wall: Wall, wallDrop = 1, rowsDown = 0): HandRound {
  return {
    balls: [],
    wall,
    wallDrop,
    rowsDown,
  };
}

/** Returns the shape the shell works out for a canvas of some CSS pixels, inside the board's margin. */
export function shapeAt(width: number, height: number): FieldShape {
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
export class FakeShell implements WallSceneOptions {
  round: HandRound = viewOf(PLAIN.start.wall);
  /** Where the fuzzball waits, or null while it flies, as the shell has it without a round played. */
  waiting: number | null = null;
  /** The boon the fuzzball waiting carries, without a round played. */
  carried: Boon | null = null;
  /** The crew, without a round played. */
  friends: Crew = { friends: [] };
  /** How the mouse and fingers aim, as the settings say. */
  aimingSet: PointerAiming = "pointAndHold";
  /** Casts the guide for the shot steered, or none. */
  casting: ((steer: Readonly<Steer>) => Guide | null) | null = null;
  /** The round played, which the ticks play on and the scene draws, or null to draw the round set by hand. */
  play: RoundPlay | null = null;
  colors: WallPalette = LIGHT;
  fieldShape: FieldShape = shapeAt(CANVAS.width, CANVAS.height);
  welcomesMotion = true;
  wantsSound = true;
  /** The chrome the board declares over the canvas, the margin it keeps around the field. */
  chrome: Insets = INSETS;
  /** The shape the shell works out as it ticks, as it does between rounds, or null. */
  shapeAsked: FieldShape | null = null;
  readonly ticks: number[] = [];
  /** The steering handed over with each tick. */
  readonly steers: Readonly<Steer>[] = [];
  readonly layouts: FieldMetrics[] = [];
  readonly commands: FieldCommand[] = [];
  /** What the scene handed over at each bake of the atlas to picture the kinds with, the last bake's last. */
  readonly bakes: (() => Pictures)[] = [];

  readonly tick = (deltaMs: number, steer: Readonly<Steer>): void => {
    this.ticks.push(deltaMs);
    // The steering hands the same record each frame, so a copy is kept.
    this.steers.push({ ...steer });
    if (this.shapeAsked) this.fieldShape = this.shapeAsked;
    this.play?.advance(deltaMs, {
      pace: FLIGHT_PACE,
      speed: "normal",
      fast: false,
      speedUp: false,
      motion: this.welcomesMotion,
      held: false,
    });
  };
  readonly view = (): RoundView =>
    this.play?.view ?? {
      ...this.round,
      events: this.loggedEvents,
      beats: this.loggedBeats,
    };
  readonly waitingX = (): number | null =>
    this.play ? this.play.waitingX : this.waiting;
  readonly boon = (): Boon | null => {
    if (!this.play) return this.carried;
    switch (this.play.phase) {
      case "aiming":
        return this.play.start.boon;
      case "flying":
        return null;
      case "settling":
      case "still":
        return this.play.round?.next.boon ?? null;
    }
  };
  readonly crew = (): Crew => this.play?.start.crew ?? this.friends;
  readonly guide = (): Guide | null => {
    const steer = this.steers.at(-1);
    return this.casting && steer ? this.casting(steer) : null;
  };
  readonly pointerAiming = (): PointerAiming => this.aimingSet;
  readonly palette = (): WallPalette => this.colors;
  readonly shape = (): FieldShape => this.fieldShape;
  readonly motion = (): boolean => this.welcomesMotion;
  readonly sound = (): boolean => this.wantsSound;
  readonly onLayout = (metrics: FieldMetrics): void => {
    this.layouts.push(metrics);
  };
  readonly command = (command: FieldCommand): void => {
    this.commands.push(command);
  };
  readonly onPictures = (pictures: () => Pictures): void => {
    this.bakes.push(pictures);
  };

  /** Shows a wall standing still. */
  showWall(wall: Wall): void {
    this.round = viewOf(wall);
  }

  /** Shows the wall coming down a step's row, eased down as far as given. */
  bringDown(wall: Wall, wallDrop: number): void {
    this.round = viewOf(wall, wallDrop, 1);
  }

  /** Aims a round of the fixtures, which the ticks play on, and lets it fly. */
  fly(fixture: FlightFixture): RoundPlay {
    const play = this.aim(fixture);
    play.release(fixture.round);
    return play;
  }

  /** Aims a round of the fixtures, which the ticks play on. */
  aim(fixture: FlightFixture): RoundPlay {
    this.play = new RoundPlay(fixture.start);
    return this.play;
  }

  /** Shows the round set by hand as having reached some events since the last frame, each with the effects given. */
  reach(...events: readonly ReachedEvent[]): void {
    for (const [event, flourishes, sound = null] of events) {
      const logged = this.loggedEvents.next();
      logged.event = event;
      logged.effects = { flourishes, sound };
    }
  }

  /** Shows the round set by hand as having reached some beats since the last frame. */
  beat(...beats: readonly Beat[]): void {
    for (const beat of beats) this.loggedBeats.next().beat = beat;
  }

  /** The events the round set by hand has reached. */
  private readonly loggedEvents = new EventLog<LoggedEvent>(64, () => ({
    serial: 0,
    event: LANDING,
    effects: QUIET,
  }));

  /** The beats the round set by hand has reached. */
  private readonly loggedBeats = new EventLog<LoggedBeat>(16, () => ({
    serial: 0,
    beat: "step",
  }));
}

/** Sets a shell up for a player who prefers less motion. */
export function stillness(shell: FakeShell): void {
  shell.welcomesMotion = false;
}

/** A running headless scene, its fake shell, and the bake recorder started before it booted. */
export interface Board {
  readonly shell: FakeShell;
  readonly run: SceneRun<WallScene>;
  readonly scene: WallScene;
  readonly baked: (key: string) => BakeCommand[];
}

/**
 * Runs the scene for a shell, on a canvas of some CSS pixels, its first
 * frame drawn, till the case that runs it finishes.
 */
export async function startBoard(
  setUp?: (shell: FakeShell) => void,
  canvas: { readonly width: number; readonly height: number } = CANVAS,
): Promise<Board> {
  // What the wall's bake shows is read from what it was handed from the
  // start, as a headless game draws no pixels.
  const baked = recordBakes(Textures.DynamicTexture.prototype);
  onTestFinished(() => {
    vi.restoreAllMocks();
  });
  const shell = new FakeShell();
  shell.fieldShape = shapeAt(canvas.width, canvas.height);
  setUp?.(shell);
  const make = makeWallScene(shell);
  const { run } = await runKeyedScene(
    (surroundings) => make({ ...surroundings, insets: () => shell.chrome }),
    canvas,
  );
  run.advance(16);
  return { shell, run, scene: run.scene, baked };
}

/** Resizes the canvas, the shell working the shape out for it as it does between rounds, and draws a frame. */
export function resizeTo(board: Board, width: number, height: number): void {
  board.run.game.scale.resize(width, height);
  board.shell.fieldShape = shapeAt(width, height);
  board.run.advance(16);
}

/** Returns a number rounded to nine places, past which its arithmetic may stray. */
export function rounded(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

/** Returns the rectangles a `Graphics` fills in a color, as drawn. */
export function rectsIn(
  graphics: GameObjects.Graphics,
  color: number,
): { x: number; y: number; width: number; height: number }[] {
  let filling: number | null = null;
  return commandsOf(graphics).flatMap((command) => {
    if (command.kind === "fillStyle") filling = command.color;
    if (command.kind !== "fillRect" || filling !== color) return [];
    const { x, y, width, height } = command;
    return [{ x, y, width, height }];
  });
}

/** Returns the box the field's frame bounds, around every rectangle the rim draws in the frame's color. */
export function frameOf(scene: WallScene): PixelRect {
  const rects = rectsIn(scene.field.rim, LIGHT.line);
  const left = Math.min(...rects.map(({ x }) => x));
  const top = Math.min(...rects.map(({ y }) => y));
  const right = Math.max(...rects.map(({ x, width }) => x + width));
  const bottom = Math.max(...rects.map(({ y, height }) => y + height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Returns the main camera's viewport on the canvas, and where in the world it looks. */
export function cameraOf(
  scene: WallScene,
): PixelRect & { scrollX: number; scrollY: number } {
  const { x, y, width, height, scrollX, scrollY } = scene.cameras.main;
  return { x, y, width, height, scrollX, scrollY };
}

/** Returns how many of a set of images show. */
export function showing(images: readonly GameObjects.Image[]): number {
  return images.filter((image) => image.visible).length;
}

/** Returns each object's place in the list it is drawn from, counted from the back. */
export function placesInLayer(
  objects: readonly GameObjects.GameObject[],
): number[] {
  return objects.map((object) => object.displayList.getIndex(object));
}

/** Returns the place in the scene of the layer an object is drawn in, counted from the back, or -1 where it is in none. */
export function layerPlaceOf(
  scene: WallScene,
  object: GameObjects.GameObject | undefined,
): number {
  const layer = object?.displayList;
  return layer instanceof GameObjects.Layer
    ? scene.children.getIndex(layer)
    : -1;
}
