// The shell's part, played for the scene's specs: a field's play, moved on by
// the scene's frames as the game service moves it, and what the scene tells
// the shell, kept; and `startSky()`, which runs the scene for it.

import { FieldPlay } from "@fz/core/field_play";
import type { RunCommand } from "@fz/core/run";
import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import {
  type SceneRun,
  type SceneRunOptions,
  runScene,
} from "@fz/phaser/testing";
import type { FieldEvent } from "../rules/field/events";
import {
  type Field,
  layOut,
  steerField,
  stepField,
} from "../rules/field/field";
import { MOST_FRAME_MS, createFieldClock } from "../rules/stepper";
import { PINNED_TUNING } from "../rules/tuning";
import type { Steer } from "../rules/you/steer";
import {
  type FuzzSnoozeScene,
  type FuzzSnoozeSceneOptions,
  makeFuzzSnoozeScene,
} from "../scene/fuzz_snooze_scene";
import type { Pictures } from "../view/art/pictures";
import type { FieldFrame } from "../view/board/frame";
import type { CssLayout } from "../view/board/layout";
import { type ArtPalette, artPalette } from "../view/colors/art_palette";
import { type Feel, PINNED_FEEL } from "../view/feel";
import { HeldWays } from "../view/input/held_ways";
import { DEFAULT_TOUCH, type TouchSettings } from "../view/input/touch";
import type { SoundName } from "../view/sounds/sounds";

/** The art's colors in a light palette. */
export const LIGHT: ArtPalette = artPalette(
  { panel: "#f1f3f5", text: "#1b1f24", muted: "#5e6978", warning: "#946400" },
  "light",
);

/** The art's colors in a dark palette. */
export const DARK: ArtPalette = artPalette(
  { panel: "#172741", text: "#e6edf7", muted: "#92a4c0", warning: "#fee267" },
  "dark",
);

/** The frame the scene is handed, one object for a game, written again each frame. */
interface PlayedFrame {
  readonly field: Field;
  alpha: number;
  playMs: number;
}

/** Plays the shell's part: a field's play, which the scene moves on, and what the scene tells it, kept. */
export class FakeShell implements FuzzSnoozeSceneOptions {
  /** The chrome over the canvas. */
  chrome: Insets = NO_INSETS;
  /** The palette the sky is drawn in. */
  colors: ArtPalette = LIGHT;
  /** The feel handed to the scene, as the debug menu tunes it. */
  tunedFeel: Feel = PINNED_FEEL;
  /** Whether the player welcomes motion. */
  welcomesMotion = true;
  /** Whether the player wants sound. */
  wantsSound = true;
  /** How the player steers by touch and sparks, as the settings have it. */
  touches: TouchSettings = DEFAULT_TOUCH;
  /** What the keys and the shell's buttons ask for. */
  readonly held = new HeldWays();
  /** The shell's own sounds asked for since the scene last took them, in order. */
  readonly cued: SoundName[] = [];
  /** The time each frame moved the game on by, in milliseconds. */
  readonly ticks: number[] = [];
  /** The steering each frame moved the game on by. */
  readonly steers: Steer[] = [];
  /** Each command the scene sent, in order. */
  readonly commands: RunCommand[] = [];
  /** Where the scene said the sky and the parts around it lie, each time it laid them out. */
  readonly layouts: CssLayout[] = [];
  /** What the scene handed over to draw the page's pictures by, each time it did. */
  readonly pictures: (() => Pictures)[] = [];

  private games = 0;
  private shown: PlayedFrame;
  private play: FieldPlay<Field, Steer, FieldEvent, PlayedFrame>;

  /** Starts with a field, or with a new game's of seed 1. */
  constructor(field: Field = layOut(1, "normal", PINNED_TUNING)) {
    this.shown = { field, alpha: 0, playMs: 0 };
    this.play = playOf(this.shown);
  }

  /** The field in play. */
  get field(): Field {
    return this.shown.field;
  }

  /** Begins another game on a field, which the scene hears as a new run. */
  begin(field: Field): void {
    this.shown = { field, alpha: 0, playMs: 0 };
    this.play = playOf(this.shown);
    this.games += 1;
  }

  readonly tick = (
    deltaMs: number,
    steer: Readonly<Steer>,
    hear: (event: Readonly<FieldEvent>) => void,
  ): void => {
    this.ticks.push(deltaMs);
    this.steers.push({ ...steer });
    this.shown.playMs += Math.min(deltaMs, MOST_FRAME_MS);
    this.play.advance(deltaMs, steer, hear);
  };
  readonly frame = (): FieldFrame => this.shown;
  readonly run = (): number => this.games;
  readonly palette = (): ArtPalette => this.colors;
  readonly feel = (): Feel => this.tunedFeel;
  readonly motion = (): boolean => this.welcomesMotion;
  readonly sound = (): boolean => this.wantsSound;
  readonly shellSounds = (): readonly SoundName[] => this.cued.splice(0);
  readonly touch = (): TouchSettings => this.touches;
  readonly command = (command: RunCommand): void => {
    this.commands.push(command);
  };
  readonly onLayout = (layout: CssLayout): void => {
    this.layouts.push(layout);
  };
  readonly onPictures = (pictures: () => Pictures): void => {
    this.pictures.push(pictures);
  };
}

/** Returns the play of a frame's field, by the rules and their clock. */
function playOf(
  shown: PlayedFrame,
): FieldPlay<Field, Steer, FieldEvent, PlayedFrame> {
  return new FieldPlay(
    shown.field,
    { steer: steerField, step: stepField },
    createFieldClock(),
    shown,
  );
}

/** Describes the scene run for a shell. */
export interface Sky {
  readonly shell: FakeShell;
  readonly run: SceneRun<FuzzSnoozeScene>;
  readonly scene: FuzzSnoozeScene;
}

/**
 * Runs the scene for a shell, on a canvas 400 pixels square unless given
 * another, until the test finishes, no frame of it drawn yet; the chrome over
 * the canvas is the shell's to change as it runs.
 */
export async function runSky(
  shell: FakeShell = new FakeShell(),
  options: Omit<SceneRunOptions, "insets"> = {},
): Promise<Sky> {
  const make = makeFuzzSnoozeScene(shell);
  const run = await runScene(
    (surroundings) => make({ ...surroundings, insets: () => shell.chrome }),
    options,
  );
  onTestFinished(() => {
    run.destroy();
  });
  return { shell, run, scene: run.scene };
}

/** Runs the scene for a shell as {@link runSky} does, and draws its first frame. */
export async function startSky(
  shell?: FakeShell,
  options?: Omit<SceneRunOptions, "insets">,
): Promise<Sky> {
  const sky = await runSky(shell, options);
  sky.run.advance(16);
  return sky;
}
