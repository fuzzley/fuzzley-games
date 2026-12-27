import { recordOf } from "@fz/core/records";
import type { RunCommand } from "@fz/core/run";
import type { SceneSurroundings } from "@fz/phaser/host";
import type { Viewport } from "@fz/phaser/layout";
import {
  BakedAtlas,
  canvasChanged,
  onFirstFrame,
  picturesWhenAsked,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { Scene } from "phaser";
import type { FieldEvent } from "../rules/field/events";
import type { Steer } from "../rules/you/steer";
import { PICTURE_FRAMES, type Pictures } from "../view/art/pictures";
import { FieldDrawing } from "../view/board/field_drawing";
import type { FieldFrame } from "../view/board/frame";
import {
  type CssLayout,
  type SkyLayout,
  cssLayoutOf,
  layoutOf,
} from "../view/board/layout";
import type { ArtPalette } from "../view/colors/art_palette";
import { type Feel, feelFor } from "../view/feel";
import type { HeldWays } from "../view/input/held_ways";
import { Steering } from "../view/input/steering";
import type { TouchSettings } from "../view/input/touch";
import type { SoundName } from "../view/sounds/sounds";
import { ATLAS, SKY_ATLAS } from "./atlas";
import {
  LAYERS,
  SPRITES_AT_FIRST,
  SPRITE_LISTS,
  type SpriteList,
} from "./layers";
import { BoltsPainter } from "./painters/bolts_painter";
import { FuzzballsPainter } from "./painters/fuzzballs_painter";
import { SkyPainter } from "./painters/sky_painter";
import { SpritesPainter } from "./painters/sprites_painter";
import { hearFingers, hearKeys, letGoAway } from "./player_input";
import { SkyCamera } from "./sky_camera";
import { SkySounds } from "./sky_sounds";

/** What the scene asks of the shell, and tells it. */
export interface FuzzSnoozeSceneOptions {
  /**
   * Moves the game on by the time a frame took, in milliseconds, steered as
   * the frame's keys, buttons and fingers steer it, and hands `hear` each
   * event of the field since the last frame, once: called once a frame,
   * whether or not the game is paused.
   */
  readonly tick: (
    deltaMs: number,
    steer: Readonly<Steer>,
    hear: (event: Readonly<FieldEvent>) => void,
  ) => void;
  /** Returns the field to draw, as the last {@link tick} left it: one object for the whole of a game. */
  readonly frame: () => FieldFrame;
  /**
   * Returns how many games have begun since the page loaded, each new game
   * or game taken up adding one; at a new number the scene forgets what the
   * last game set off.
   */
  readonly run: () => number;
  /** Returns the colors to draw in, from the page's roles; a new value paints everything again. */
  readonly palette: () => ArtPalette;
  /** Returns the feel before Less motion, the debug menu's tuned copy or the pinned one; a new value plays at once. */
  readonly feel: () => Feel;
  /** Returns whether the player welcomes motion; without it, the feel is Less motion's. */
  readonly motion: () => boolean;
  /** Returns whether the player wants sound, which the scene mutes the game's sound by. */
  readonly sound: () => boolean;
  /** Returns the shell's own sounds asked for since the last call, in order, which the scene takes and plays each frame so none piles up. */
  readonly shellSounds: () => readonly SoundName[];
  /** Returns how the player steers by touch and sparks, as the settings have it: a new way or drag speed is read by from the next press, and Always spark goes into each frame's steering. */
  readonly touch: () => TouchSettings;
  /**
   * What the keys and the shell's buttons ask for, which the scene writes
   * its keys into and reads into each frame's steering.
   *
   * The shell lets go of it as a game goes on after a pause and as another
   * begins, and the scene then drops every finger already down as well, by
   * its {@link HeldWays.timesLetGo}.
   */
  readonly held: HeldWays;
  /** Takes what one of `RUN_KEYS` asks of the run, once for each press and never for a key's repeat, whatever the game is at: the shell makes of it what fits where the run stands, another game among it once one has ended. */
  readonly command: (command: RunCommand) => void;
  /** Takes where the sky and the shell's parts around it now lie on the canvas, as they are first laid out and at each change. */
  readonly onLayout: (layout: CssLayout) => void;
  /** Takes how the shell gets the pictures it shows beside the canvas, once they can be drawn and again each time they are drawn anew, in a new palette or at a new size: it encodes them as it is first called, so call it only as they are shown. */
  readonly onPictures: (pictures: () => Pictures) => void;
}

/**
 * Draws Fuzz Snooze's sky and all that is on it, laid out again as the canvas
 * or the chrome over it changes, and painted again in a new palette, and
 * moves the game on with each frame, steered as the player steers it, and
 * plays its sounds while they want them.
 */
export class FuzzSnoozeScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws what lies still: the sky's ground, its edge and its specks, and the rug. */
  sky!: SkyPainter;
  /** Draws the fuzzballs, over the sky. */
  fuzzballs!: FuzzballsPainter;
  /** Draws each of a frame's lists of sprites, over the fuzzballs: the yawns, the sparks, the tufts and the rings. */
  sprites!: Readonly<Record<SpriteList, SpritesPainter>>;
  /** Draws a jolt's bolts, over the sprites. */
  bolts!: BoltsPainter;
  /** Plays the sounds. */
  sounds!: SkySounds;
  /** Shows it all from the top of the sky's edge down, and shakes it. */
  private camera!: SkyCamera;

  /** Makes each frame's steering of the keys, the fingers and the shell's buttons. */
  private steering!: Steering;
  /** What each frame draws of the field. */
  private readonly drawing = new FieldDrawing();
  /** The canvas as the sky was last laid out on it. */
  private viewport!: Viewport;
  /** Where the sky was last laid out. */
  private layout!: SkyLayout;
  /** Bakes the art, in the shell's palette and for the width the sky is laid out at. */
  private atlas!: BakedAtlas<ArtPalette>;
  /** The game last drawn, as {@link FuzzSnoozeSceneOptions.run} counts them. */
  private drawnRun!: number;
  /** The feel before Less motion, and whether the player welcomed motion, as {@link feel} was last worked out from them. */
  private tunedFeel!: Feel;
  private welcomesMotion!: boolean;
  /** The feel each frame is drawn by. */
  private feel!: Feel;

  /** Takes an event of the field in: made once, so a frame makes no function for it. */
  private readonly hear = (event: Readonly<FieldEvent>): void => {
    const { playMs } = this.options.frame();
    this.drawing.hear(event, playMs);
    this.sounds.hearEvent(event, playMs, this.feel);
  };

  constructor(
    private readonly options: FuzzSnoozeSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("fuzz-snooze-scene");
    super(key);
    this.key = key;
  }

  /**
   * Lays the sky out, bakes the art for it, builds what draws it, back to
   * front, tells the shell where it lies and how it gets its pictures,
   * starts loading the sounds, and hears the keys and the fingers.
   */
  create(): void {
    this.drawnRun = this.options.run();
    this.measure();
    this.steering = new Steering(this.options.held, this.layout);
    this.atlas = new BakedAtlas(
      this,
      SKY_ATLAS,
      this.options.palette(),
      this.artScale(),
    );
    const layers = recordOf(LAYERS, () => this.add.layer());
    this.sky = new SkyPainter(this, layers.sky, layers.lintel);
    this.fuzzballs = new FuzzballsPainter(this, layers.fuzzballs);
    this.sprites = recordOf(
      SPRITE_LISTS,
      (list) => new SpritesPainter(this, layers[list], SPRITES_AT_FIRST[list]),
    );
    this.bolts = new BoltsPainter(this, layers.bolts);
    this.camera = new SkyCamera(this.cameras.main);
    this.sounds = new SkySounds(this);
    this.paint();
    this.place();
    hearKeys(this, this.steering.keys, this.options.command);
    hearFingers(this, this.steering.fingers, {
      touch: this.options.touch,
      fit: () => {
        this.fit();
      },
    });
    letGoAway(this, this.options.held);
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Moves the game on by the frame's time, steered as the player steers it,
   * and draws it, the sky laid out again on a new canvas or under new
   * chrome, and the art baked again for that and in a new palette; and plays
   * each sound the frame called for.
   */
  override update(_time: number, deltaMs: number): void {
    this.fit();
    this.forgetLastRun();
    this.feelNow();
    this.options.tick(deltaMs, this.steer(), this.hear);
    this.sounds.hearShell(this.options.shellSounds());
    this.draw();
    this.sounds.play(this.options.sound());
  }

  /** Draws the field as it now stands. */
  private draw(): void {
    const { drawing, options, layout, feel } = this;
    const frame = drawing.draw(options.frame(), layout, feel);
    const zoom = this.zoom();
    this.fuzzballs.draw(frame.fuzzballs, zoom);
    for (const list of SPRITE_LISTS) this.sprites[list].draw(frame[list], zoom);
    this.bolts.draw(frame.bolts, this.atlas.palette.static);
    this.camera.shake(frame.shift);
  }

  /** Returns how the player steers the frame, as the keys, the fingers and the shell's buttons have it: once a frame, as it takes the presses since the last. */
  private steer(): Readonly<Steer> {
    const { frame, touch } = this.options;
    return this.steering.read(frame().field, touch(), this.feel);
  }

  /** Works the feel out anew where the shell hands another or the player set motion otherwise. */
  private feelNow(): void {
    const tuned = this.options.feel();
    const welcomesMotion = this.options.motion();
    if (tuned === this.tunedFeel && welcomesMotion === this.welcomesMotion) {
      return;
    }
    this.tunedFeel = tuned;
    this.welcomesMotion = welcomesMotion;
    this.feel = feelFor(tuned, welcomesMotion);
  }

  /** Forgets what the last game set off, once another is on the board. */
  private forgetLastRun(): void {
    const run = this.options.run();
    if (run === this.drawnRun) return;
    this.drawnRun = run;
    this.drawing.forget();
    this.sounds.forget();
  }

  /**
   * Lays the sky out again where the canvas or the chrome over it changed,
   * and bakes and paints the art again where that or a new palette asks for
   * it. The atlas isn't asked otherwise, since asking makes a record.
   */
  private fit(): void {
    const palette = this.options.palette();
    const moved = this.moved();
    if (moved) this.measure();
    if (moved || palette !== this.atlas.palette) {
      if (this.atlas.bakeFor(palette, this.artScale())) this.paint();
    }
    if (moved) this.place();
  }

  /** Returns whether the canvas, its pixel ratio or the chrome over it changed. */
  private moved(): boolean {
    return (
      canvasChanged(this, this.viewport) ||
      this.viewport.insets !== this.surroundings.insets()
    );
  }

  /** Works out where the sky lies on the canvas as it now is. */
  private measure(): void {
    this.viewport = viewportOf(this, this.surroundings.insets());
    this.layout = layoutOf(this.viewport);
  }

  /** Returns the scale the art is drawn at: a width of the sky, at the canvas's pixel ratio. */
  private artScale(): ArtScale {
    return { unit: this.layout.cell, pixelRatio: this.viewport.pixelRatio };
  }

  /** Returns how many times the size it was baked at the art is drawn: 1, but on a canvas larger than it is ever baked for. */
  private zoom(): number {
    return this.layout.cell / this.atlas.scale.unit;
  }

  /** Paints what isn't baked in the palette the art was last baked in, and hands the shell that bake's pictures. */
  private paint(): void {
    this.sky.paint(this.atlas.palette);
    this.options.onPictures(picturesWhenAsked(this, ATLAS, PICTURE_FRAMES));
  }

  /** Puts the sky where it was last laid out, has the fingers read by it, and tells the shell where. */
  private place(): void {
    this.steering.fingers.measure(this.layout);
    this.sky.place(this.layout, this.zoom());
    this.camera.fit(this.layout, this.viewport);
    this.options.onLayout(cssLayoutOf(this.layout));
  }
}

/** Returns what builds a Fuzz Snooze scene, for the canvas to show. */
export function makeFuzzSnoozeScene(
  options: FuzzSnoozeSceneOptions,
): (surroundings: SceneSurroundings) => FuzzSnoozeScene {
  return (surroundings) => new FuzzSnoozeScene(options, surroundings);
}
