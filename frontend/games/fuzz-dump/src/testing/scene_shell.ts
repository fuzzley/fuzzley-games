// The shell's part, played for the scene's specs: a real play of a game,
// moved on by the scene's ticks as the game service moves it, and what the
// scene tells the shell, kept; and `startBoard()`, which runs the scene for
// it.

import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CssRect } from "@fz/phaser/layout";
import {
  type SceneRun,
  type SceneRunOptions,
  runScene,
} from "@fz/phaser/testing";
import type { RunCommand } from "@fz/core/run";
import type { Game } from "../rules/game/game";
import { type ShownGame, shownGame } from "../rules/game/shown";
import type { Command } from "../rules/play/commands";
import type { PlayEvent } from "../rules/play/events";
import { createField } from "../rules/play/field";
import type { Step } from "../rules/play/steps";
import { FuzzDumpPlay, startPlay } from "../rules/play/play";
import type { BoardTouch } from "../scene/board_pointer";
import {
  type FuzzDumpScene,
  type FuzzDumpSceneOptions,
  makeFuzzDumpScene,
} from "../scene/fuzz_dump_scene";
import { type ArtPalette, artPalette } from "../view/colors/art_palette";
import type { BoardCommand } from "../view/input/commands";
import { HeldWays } from "../view/input/held_ways";
import { TOUCH_FEEL, type TouchFeel } from "../view/input/touch";
import { type LifeFeel, PINNED_LIFE_FEEL } from "../view/life/life_feel";
import type { SoundName } from "../view/sounds/sounds";
import { type Feel, PINNED_FEEL } from "../view/timeline/feel";
import { type PlayMs, playMsAtStep } from "../view/timeline/play_ms";
import { DARK_ART, LIGHT_ART } from "./art_roles";

/** The art's colors in a light palette. */
export const LIGHT: ArtPalette = artPalette(LIGHT_ART, "light");

/** The art's colors in a dark palette. */
export const DARK: ArtPalette = artPalette(DARK_ART, "dark");

/** Returns the play of a game set up as a spec draws it, from where it stands, its clump in play as it has it. */
export function playOf(game: Game): FuzzDumpPlay {
  return new FuzzDumpPlay(createField(game));
}

/** Plays the shell's part: a game's real play, which the scene moves on, and what the scene tells it, kept. */
export class SceneShell implements FuzzDumpSceneOptions {
  /** The game's play, which each tick moves on. */
  play: FuzzDumpPlay;
  /**
   * Whether the game is in play, so its commands are taken: no longer once
   * it ends, as the service has it. Its time moves on either way, so the
   * end's moment plays out.
   */
  playing = true;
  /** The step the game ended at, as the play logged its end, or null before it ends. */
  overAt: Step | null = null;
  /** The chrome over the canvas. */
  chrome: Insets = NO_INSETS;
  /** The palette the board is drawn in. */
  colors: ArtPalette = LIGHT;
  /** Whether the player welcomes motion. */
  welcomesMotion = true;
  /** Whether the player wants sound. */
  wantsSound = true;
  /** The way a finger plays the board, as the settings have it. */
  wayOfTouch: BoardTouch = "swipe";
  /** Whether a flick down drops the clump, as the settings have it. */
  flickDrops = true;
  /** The numbers a finger is read by, as the debug menu tunes them. */
  tunedTouch: TouchFeel = TOUCH_FEEL;
  /** The view's feel the shell hands the scene, as the debug menu tunes it. */
  tunedFeel: Feel = PINNED_FEEL;
  /** The numbers of the fuzzballs' life the shell hands the scene, as the debug menu tunes them. */
  tunedLife: LifeFeel = PINNED_LIFE_FEEL;
  /** How many games have begun, as `run()` says. */
  games = 0;
  /** The ways the clump is held going, which the board's keys share with the shell's buttons. */
  readonly held = new HeldWays();
  /** The shell's own sounds asked for since the scene last took them, in order. */
  readonly cued: SoundName[] = [];
  /** The shell's own sounds the next tick asks for, as the service's count and result card do. */
  readonly cuedInTick: SoundName[] = [];
  /** Each event the play handed the scene, in order. */
  readonly heard: PlayEvent[] = [];
  /** Each command the scene sent, in order, the run's among them. */
  readonly commands: BoardCommand[] = [];
  /** Each frame's time the scene moved the game on by. */
  readonly ticks: number[] = [];
  /** Where the scene said the board lies, each time it laid it out. */
  readonly layouts: CssRect[] = [];
  /** The game's commands since the last frame, which the next tick hands the play. */
  private readonly queued: Command[] = [];
  /** The game as the rules last showed it. */
  private shownNow: ShownGame;
  /** The serial of the play's latest event as the game was last shown. */
  private shownAt: number;

  /** Starts with a game set up as a spec draws it, or a new game of seed 1, its first clump coming in. */
  constructor(game?: Game) {
    this.play = game === undefined ? startPlay(1) : playOf(game);
    this.shownNow = shownGame(this.play.field.game);
    this.shownAt = this.play.field.events.latest;
  }

  /** Begins another game, a new game of seed 2 unless given another play, which the scene hears as a new run. */
  begin(play: FuzzDumpPlay = startPlay(2)): void {
    this.play = play;
    this.queued.length = 0;
    this.games++;
    this.show();
  }

  readonly tick = (
    deltaMs: number,
    hear: (event: PlayEvent, at: Step) => void,
  ): void => {
    this.ticks.push(deltaMs);
    this.play.advance(deltaMs, { commands: this.queued }, ({ at, event }) => {
      if (event.type === "over") {
        this.playing = false;
        this.overAt = at;
      }
      this.heard.push(event);
      hear(event, at);
    });
    this.queued.length = 0;
    if (this.play.field.events.latest !== this.shownAt) this.show();
    this.cued.push(...this.cuedInTick.splice(0));
  };
  readonly run = (): number => this.games;
  readonly shown = (): ShownGame => this.shownNow;
  readonly playMs = (): PlayMs => playMsAtStep(this.play.field.now);
  readonly palette = (): ArtPalette => this.colors;
  readonly motion = (): boolean => this.welcomesMotion;
  readonly feel = (): Feel => this.tunedFeel;
  readonly life = (): LifeFeel => this.tunedLife;
  readonly sound = (): boolean => this.wantsSound;
  readonly touchWay = (): BoardTouch => this.wayOfTouch;
  readonly flickToDrop = (): boolean => this.flickDrops;
  readonly touch = (): TouchFeel => this.tunedTouch;
  readonly sounds = (): readonly SoundName[] => this.cued.splice(0);
  readonly onLayout = (board: CssRect): void => {
    this.layouts.push(board);
  };
  readonly command = (command: BoardCommand): void => {
    this.commands.push(command);
    if (typeof command !== "string" && this.playing) this.queued.push(command);
  };

  /** Returns the run's commands the scene sent, in order. */
  runCommands(): readonly RunCommand[] {
    return this.commands.filter(
      (command): command is RunCommand => typeof command === "string",
    );
  }

  /** Shows the game as the play has it now. */
  private show(): void {
    this.shownNow = shownGame(this.play.field.game);
    this.shownAt = this.play.field.events.latest;
  }
}

/** Describes the scene run for a shell. */
export interface Board {
  readonly shell: SceneShell;
  readonly run: SceneRun<FuzzDumpScene>;
  readonly scene: FuzzDumpScene;
}

/**
 * Runs the scene for a shell, on a canvas 400 pixels square unless given
 * another, until the test finishes, and draws its first frame; the chrome
 * over the canvas is the shell's to change as it runs.
 */
export async function startBoard(
  shell: SceneShell = new SceneShell(),
  canvas: Pick<SceneRunOptions, "width" | "height"> = {},
): Promise<Board> {
  const make = makeFuzzDumpScene(shell);
  const run = await runScene(
    (surroundings) => make({ ...surroundings, insets: () => shell.chrome }),
    canvas,
  );
  onTestFinished(() => {
    run.destroy();
  });
  run.advance(16);
  return { shell, run, scene: run.scene };
}
