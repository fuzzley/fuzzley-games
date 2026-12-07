import { NO_INSETS } from "@fz/phaser/insets";
import { type SceneRun, runKeyedScene } from "@fz/phaser/testing";
import type { Game, GameObjects } from "phaser";
import { reshapeField } from "../../rules/field/field";
import {
  type ServeGuide,
  createServeGuide,
  serveGuide,
} from "../../rules/field/guide";
import type { Place } from "../../rules/levels/levels";
import { FIELD_HEIGHT, TALLEST_FIELD } from "../../rules/tuning";
import { fieldFrom } from "../../testing/field_picture";
import type { Pictures } from "../../view/art/art";
import { type BricksPalette, bricksPalette } from "../../view/colors/palette";
import {
  type FieldMetrics,
  fieldMetrics,
} from "../../view/field/field_metrics";
import type { FieldFrame } from "../../view/field/frame";
import type { FieldCommand } from "../../view/steering/controls";
import type { PlayerSteer } from "../../view/steering/steering";
import type { TouchSteering } from "../../view/steering/touch_steering";
import {
  type BricksScene,
  type BricksSceneOptions,
  makeBricksScene,
} from "../bricks_scene";

/** The light-mode field palette used by default in scene specs. */
export const LIGHT = bricksPalette(
  {
    panel: "#f1f3f5",
    text: "#1b1f24",
    accent: "#2f7d4f",
    danger: "#c62828",
    warning: "#a84b06",
  },
  "light",
);

/** The dark-mode field palette used when testing theme switches in scene specs. */
export const DARK = bricksPalette(
  {
    panel: "#1c2329",
    text: "#eceff1",
    accent: "#e0b13a",
    danger: "#f47c74",
    warning: "#f39a4b",
  },
  "dark",
);

/** The field the scenes start on: a plain brick and a tough one, top left. */
export const ROWS_DRAWN: readonly string[] = ["o3"];

/** What the scene handed the shell on a frame. */
export interface Tick {
  readonly deltaMs: number;
  readonly steer: PlayerSteer;
}

/** Plays the shell's part, keeping what the scene tells it. */
export class FakeShell implements BricksSceneOptions {
  /** The field shown, which a spec may change as the rules would. */
  field = fieldFrom(ROWS_DRAWN);
  alpha = 0;
  colors: BricksPalette = LIGHT;
  welcomesMotion = true;
  steering: TouchSteering = "drag";
  wantsSound = true;
  chimesCalled = 0;
  fingerSpace = 0;
  /** The place the level's set is in. */
  whereabouts: Place = "playroom";
  /** The height the shell makes the field as it ticks, as the game does when the board asks, or null. */
  heightAsked: number | null = null;
  readonly ticks: Tick[] = [];
  readonly layouts: FieldMetrics[] = [];
  readonly commands: FieldCommand[] = [];
  /** The aim the last frame steered as each command came, which the rules launch at. */
  readonly aimsAtCommands: (number | null)[] = [];
  /**
   * What the scene handed over at each bake of the atlas to picture How to
   * play's art with, a bake each, the last bake's last.
   */
  readonly bakes: (() => Pictures)[] = [];
  /** The serve's guide, worked out from the field as the steering shows it, made once. */
  readonly guide = createServeGuide();
  /**
   * Whether the frame keeps handing over the guide as it last stood, as a
   * game that pauses moves its field on no more, rather than as each
   * frame's steering shows it.
   */
  keepsGuide = false;
  /** The guide the frame hands over, or null. */
  private handed: Readonly<ServeGuide> | null = null;

  readonly tick = (deltaMs: number, steer: Readonly<PlayerSteer>): void => {
    this.ticks.push({ deltaMs, steer: { ...steer } });
    if (this.heightAsked !== null) reshapeField(this.field, this.heightAsked);
    if (this.keepsGuide) return;
    const shows = steer.showsGuide;
    if (shows) serveGuide(this.field, this.guide);
    this.handed = shows ? this.guide : null;
  };
  readonly frame = (): FieldFrame => ({
    field: this.field,
    alpha: this.alpha,
    events: this.field.events,
    guide: this.handed,
  });
  readonly palette = (): BricksPalette => this.colors;
  readonly motion = (): boolean => this.welcomesMotion;
  readonly touch = (): TouchSteering => this.steering;
  readonly sound = (): boolean => this.wantsSound;
  readonly chimes = (): number => this.chimesCalled;
  readonly fingerRoom = (): number => this.fingerSpace;
  readonly onLayout = (metrics: FieldMetrics): void => {
    this.layouts.push(metrics);
  };
  readonly command = (command: FieldCommand): void => {
    this.commands.push(command);
    this.aimsAtCommands.push(this.ticks.at(-1)?.steer.aim ?? null);
  };
  readonly onPictures = (pictures: () => Pictures): void => {
    this.bakes.push(pictures);
  };
  readonly place = (): Place => this.whereabouts;

  /**
   * Asks the scene for How to play's pictures of the atlas as last baked, as
   * the board does as How to play opens.
   */
  askPictures(): Pictures {
    const pictures = this.bakes.at(-1);
    if (!pictures) throw new Error("No bake yet.");
    return pictures();
  }

  /** Shows a new field, as a new level does. */
  showField(rows: readonly string[]): void {
    this.field = fieldFrom(rows);
  }

  /** Returns the steering handed over on the last frame. */
  lastSteer(): PlayerSteer {
    const tick = this.ticks.at(-1);
    if (!tick) throw new Error("No frame yet.");
    return tick.steer;
  }
}

/** Gives a shell the option that says whether the run lets a press aim the serve, which it otherwise leaves out. */
export function letAim(shell: FakeShell, may: boolean): void {
  Object.assign(shell, { mayAim: () => may });
}

/** Sets a shell up for a run that lets a press aim the serve. */
export function aiming(shell: FakeShell): void {
  letAim(shell, true);
}

/** Sets a shell up for a player who prefers less motion. */
export function stillness(shell: FakeShell): void {
  shell.welcomesMotion = false;
}

/** Holds the running scene, its fake shell, headless runner, and keyboard target. */
export interface Board {
  readonly shell: FakeShell;
  readonly run: SceneRun<BricksScene>;
  readonly scene: BricksScene;
  /** The element Phaser's keyboard listens on. */
  readonly keys: HTMLElement;
}

/**
 * Runs the scene for a shell, its first frame drawn, in a game readied first
 * as a spec asks, till the case that runs it finishes.
 */
export async function startBoard(
  setUp: (shell: FakeShell) => void = () => undefined,
  prepare: (game: Game) => void = () => undefined,
): Promise<Board> {
  const shell = new FakeShell();
  setUp(shell);
  const { run, keys } = await runKeyedScene(makeBricksScene(shell), {
    prepare,
  });
  run.advance(16);
  return { shell, run, scene: run.scene, keys };
}

/** Returns what a spec reads of an image: whether it shows, its frame and its place. */
export function placed(image: GameObjects.Image | undefined): object {
  return {
    visible: image?.visible,
    frame: image?.frame.name,
    x: image?.x,
    y: image?.y,
  };
}

/** Returns how many of a set of images show. */
export function showing(images: readonly GameObjects.Image[]): number {
  return images.filter((image) => image.visible).length;
}

/**
 * Returns the field's layout on the spec's 400 × 400 canvas, at a pixel to
 * a pixel, with room for a finger under it as given.
 */
export function metricsAt(
  width = 400,
  height = 400,
  fingerRoom = 0,
): FieldMetrics {
  return fieldMetrics(
    {
      width,
      height,
      pixelRatio: 1,
      insets: { ...NO_INSETS, bottom: fingerRoom },
    },
    FIELD_HEIGHT,
  );
}

/** Returns the layout of the tallest field on the spec's 400 × 400 canvas. */
export function tallestMetrics(): FieldMetrics {
  return fieldMetrics(
    { width: 400, height: 400, pixelRatio: 1, insets: NO_INSETS },
    TALLEST_FIELD,
  );
}
