// The shell's part, played for the scene's specs: what the stage shows, at
// rest or in a moment, written short, laid out on a canvas of a size, and a
// shell that hands the scene each, the scene run for it.

import { recordOf } from "@fz/core/records";
import { type SceneRun, runScene } from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { ROOM_IDS, type RoomId } from "../rules/catalog/rooms";
import { ROOM_THINGS, ROOM_THING_IDS } from "../rules/catalog/room_things";
import type { Change } from "../rules/game/change";
import type { House } from "../rules/house/decor";
import {
  type HouseOfLoomScene,
  type HouseOfLoomSceneOptions,
  makeHouseOfLoomScene,
} from "../scene/house_of_loom_scene";
import type { StagePictures } from "../scene/parts";
import type { ArtPalette } from "../view/art/art_palette";
import { ROOM_ART } from "../view/art/room/room_art";
import { THING_ART } from "../view/art/things";
import { FEEL, type FeelTuning } from "../view/moment/feel";
import { momentOf } from "../view/moment/moment_of";
import type { Moment } from "../view/moment/moment";
import { placeOf, stageLayout } from "../view/stage/stage_layout";
import type { OnStage, StageView } from "../view/stage/stage_view";
import { designPalette } from "./design_palette";
import { type ShortLook, lookOf } from "./looks";
import { type ShortDecor, decorOf } from "./rooms";
import { type TapMore, tapOn } from "./taps";

/** Each room of the house, its walls painted and its floor of boards, and nothing more. */
export const PLAIN_HOUSE: House = recordOf(ROOM_IDS, () =>
  decorOf({ walls: "paint", floor: "boards" }),
);

/** The wardrobe's drawings and the house's, each room thing dyed cocoa and answering as the catalog has it, as the shell hands them once the house's have loaded. */
export const PICTURES: StagePictures = {
  things: THING_ART,
  rooms: {
    drawings: ROOM_ART,
    catalog: recordOf(ROOM_THING_IDS, (id) => ({
      ...ROOM_THINGS[id],
      dye: "cocoa" as const,
    })),
  },
};

/** Returns a look on its backdrop, written short, in a house, the plain house unless given another. */
export function lookOn(
  short: ShortLook = {},
  house: House = PLAIN_HOUSE,
): OnStage {
  return { kind: "look", look: lookOf(short), house };
}

/** Returns the fuzzball standing small in a room being decorated, the room and the look written short. */
export function roomOn(
  room: RoomId,
  decor: ShortDecor,
  short: ShortLook = {},
): OnStage {
  return { kind: "room", room, decor: decorOf(decor), look: lookOf(short) };
}

/** Describes the canvas a stage runs on: its size in CSS pixels, and how many device pixels a CSS pixel is. */
export interface Canvas {
  readonly width: number;
  readonly height: number;
  readonly pixelRatio: number;
}

/** The canvas a stage runs on unless a spec gives another. */
export const CANVAS: Canvas = { width: 400, height: 400, pixelRatio: 1 };

/** Returns the moment a change plays as in Full motion, from a look to another, written short, tapped where a spec says, at the design's feel. */
export function momentFrom(
  change: Change,
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
): Moment {
  return momentOf(change, tapOn(was, is, more), FEEL, "full");
}

/** Plays the shell's part, handing the scene what a spec sets. */
export class FakeShell implements HouseOfLoomSceneOptions {
  /** What stands on the stage. */
  shown: OnStage = lookOn();
  /** The palette the stage is drawn in. */
  colors: ArtPalette = designPalette("light");
  /** Whether the player asks for less motion. */
  lessMotion = false;
  /** The moment the stage plays, or null before the first. */
  playing: Moment | null = null;
  /** The aside whose sounds play beside it, or null before the first. */
  heardAside: Moment | null = null;
  /** The feel the moments are built at. */
  feelTuning: FeelTuning = FEEL;
  /** The canvas the stage is laid out on. */
  canvas: Canvas = CANVAS;
  /** The drawings the stage shows. */
  drawings: StagePictures = PICTURES;
  /** Whether the player wants sound. */
  wantsSound = true;

  /** The view last handed over, and what it was made of, or null before the first. */
  private handed: { readonly view: StageView; readonly of: unknown[] } | null =
    null;

  /** Returns the view of what a spec has set: the same value until any of it changes. */
  readonly view = (): StageView => {
    const of = [this.shown, this.colors, this.lessMotion, this.canvas];
    if (this.handed?.of.every((part, at) => part === of[at]) !== true) {
      const { width, height, pixelRatio } = this.canvas;
      this.handed = {
        view: {
          on: this.shown,
          palette: this.colors,
          lessMotion: this.lessMotion,
          layout: stageLayout(
            viewport(width, height, pixelRatio),
            placeOf(this.shown),
          ),
        },
        of,
      };
    }
    return this.handed.view;
  };
  readonly moment = (): Moment | null => this.playing;
  readonly aside = (): Moment | null => this.heardAside;
  readonly feel = (): FeelTuning => this.feelTuning;
  readonly pictures = (): StagePictures => this.drawings;
  readonly sound = (): boolean => this.wantsSound;
}

/** Describes the scene run for a shell. */
export interface Stage {
  readonly shell: FakeShell;
  readonly run: SceneRun<HouseOfLoomScene>;
  readonly scene: HouseOfLoomScene;
}

/**
 * Runs the scene for a shell, set up as a spec says, on a canvas 400 pixels
 * square unless given another, until the test finishes, and draws its first
 * frame.
 */
export async function startStage(
  setUp: (shell: FakeShell) => void = () => undefined,
  canvas: Canvas = CANVAS,
): Promise<Stage> {
  const shell = new FakeShell();
  shell.canvas = canvas;
  setUp(shell);
  const run = await runScene(makeHouseOfLoomScene(shell), {
    width: Math.round(canvas.width * canvas.pixelRatio),
    height: Math.round(canvas.height * canvas.pixelRatio),
  });
  onTestFinished(() => {
    run.destroy();
  });
  run.advance(16);
  return { shell, run, scene: run.scene };
}

/** Hands the scene a moment, and draws frames of 16 ms until it stands a time into it, to the frame: one frame at the least. */
export function playTo(stage: Stage, moment: Moment, ms: number): void {
  stage.shell.playing = moment;
  stage.run.advance(16 + Math.ceil(ms / 16) * 16);
}
