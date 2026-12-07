import { isShortcut } from "@fz/core/keys";
import type { RunCommand } from "@fz/core/run";
import type { SceneSurroundings } from "@fz/phaser/host";
import type { Insets } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import {
  canvasChanged,
  onFirstFrame,
  onKeyDown,
  onKeyUp,
  onPlayerAway,
  picturesWhenAsked,
  retakeFrames,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { type GameObjects, Input, Scene } from "phaser";
import type { Torus } from "../rules/torus";
import { PICTURE_FRAMES, type Pictures } from "../view/art/art";
import type { PointsFont } from "../view/art/fx/points_art";
import { isFine, rockPictures } from "../view/art/rocks/rock_art";
import { bakedScale } from "../view/art/shapes";
import type { BeltPalette } from "../view/colors/palette";
import { farLight } from "../view/colors/rock_light";
import type { SoundSwitches } from "../view/effects/audio/sounds";
import { effectsOf, flourishesOf } from "../view/effects/flourishes/effects";
import {
  type BoardSetting,
  type FieldLayout,
  type FieldMetrics,
  deckLayout,
  fieldMetrics,
} from "../view/field/field_metrics";
import {
  type Drawn,
  type FieldEvent,
  type FieldFrame,
  type FieldView,
  type Steer,
  shipAt,
} from "../view/field/frame";
import type { PlaceId } from "../view/places/places";
import { commandOfKey } from "../view/steering/controls";
import { type Deck, deckOf } from "../view/steering/deck";
import { MOST_FINGERS, Steering } from "../view/steering/steering";
import {
  ATLAS,
  DECK_ATLAS,
  ROCK_ATLAS,
  bakeBeltAtlas,
  bakeDeckAtlas,
} from "./atlas";
import { SOUNDS_KEY } from "./belt_audio";
import { type BeltKit, type BuiltBeltKit, createBeltKit } from "./belt_kit";
import type { PaintContext } from "./painters/painter";

export { SOUNDS_KEY, type BeltKit };

/** What the scene asks of the shell, and tells it. */
export interface BeltSceneOptions {
  /** Moves the game on by the time a frame took, the ship steered as the player steers it. */
  readonly tick: (deltaMs: number, steer: Readonly<Steer>) => void;
  /** Returns the field to draw, as the game now stands. */
  readonly frame: () => FieldFrame;
  /** Returns the colors to draw in; a new value repaints the field. */
  readonly palette: () => BeltPalette;
  /** Returns whether the player welcomes motion. */
  readonly motion: () => boolean;
  /** Returns what of the sound the player wants, as the settings switch it. */
  readonly sound: () => SoundSwitches;
  /** Returns whether the ship thrusts while its wave plays on, which the thrust's hum follows. */
  readonly thrusting: () => boolean;
  /** Returns whether a lodestone is on the field while its wave plays on, which the lodestone's hum follows. */
  readonly lodestoneHums: () => boolean;
  /** Returns static's multiplier, how many times what is scored scores, which the layers over the bed join by. */
  readonly multiplier: () => number;
  /** Returns the place the wave after this one is played in, whose bed is fetched ahead. */
  readonly placeAfter: () => PlaceId;
  /** Returns how the board lays the field and the deck out; a new value lays them out again. */
  readonly board: () => BoardSetting;
  /**
   * Takes how the field and the deck were last laid out: the canvas, which the
   * next field is shaped for, the field's shape, where the field lies and the
   * room it fills, and where the deck's zones lie.
   */
  readonly onLayout: (layout: FieldLayout) => void;
  /** Takes what a key asks of the game. */
  readonly command: (command: RunCommand) => void;
  /**
   * Takes, each time the field's atlas is baked, what returns a picture of
   * every rock kind, pickup, a stray, the comet and a burr, for How to
   * play: the rocks' drawn lit, the rest encoded as the atlas holds them,
   * only as it is first called after the bake, so call it only as How to
   * play shows them.
   */
  readonly onPictures: (pictures: () => Pictures) => void;
  /**
   * Returns the font the points are written in, the board's; a new record
   * writes them anew, as the page loads a face of it late.
   */
  readonly font: () => PointsFont;
}

/** The keys the browser would otherwise scroll the page by, in Phaser's names. */
const CAPTURED_KEYS = "LEFT,RIGHT,UP,DOWN,SPACE";

/** Returned by `layeredObjects` before `create()` runs. */
const EMPTY_LAYERED: ReadonlySet<GameObjects.GameObject> = new Set();

/** Holds the layout measurements computed from the canvas, insets, board setting and field torus. */
interface MeasuredLayout {
  /** The canvas as the field was last laid out on it. */
  readonly viewport: Viewport;
  /** The chrome over the canvas as the field was last laid out, in CSS pixels. */
  readonly chrome: Insets;
  /** How the board laid the field and the deck out as they were last laid out. */
  readonly board: BoardSetting;
  /** The field's size as it was last laid out. */
  readonly torus: Torus;
  readonly metrics: FieldMetrics;
  /** Where the deck's parts lie, or null where it doesn't show. */
  readonly deckParts: Deck | null;
  /** How the field and the deck were last laid out, which the shell is told. */
  readonly layout: FieldLayout;
}

/** Holds every object and state record created in `BeltScene.create()`. */
interface BeltRuntime {
  readonly built: BuiltBeltKit;
  /** Turns the keys, the mouse and the fingers into each frame's steering. */
  readonly steering: Steering;
  /** What each frame's flourishes play from and its painters draw from, written over each frame. */
  readonly context: PaintContext;
  /** The canvas, field and deck measurements as last laid out. */
  measured: MeasuredLayout;
  /** The scale the field's atlas was last baked at. */
  baked: ArtScale;
  /** Whether the rocks were last baked with their fine marks, as the field's unit keeps them. */
  bakedFine: boolean;
  /** The pixel ratio the deck's atlas was last baked at. */
  deckBaked: number;
  /** The palette the atlas was last baked in. */
  painted: BeltPalette;
  /** The field the scene draws, which a new wave replaces. */
  shownField: FieldView;
  /** The serial of the last event of the field the scene played. */
  played: number;
  /** Whether the scene has drawn its first frame, before which it holds no bed, so none is fetched. */
  firstFrameDrawn: boolean;
}

/**
 * Draws a wave of Asteroid Breaker, handing the shell each frame's time and
 * steering before pulling the field to draw, and turns keys into commands.
 *
 * Two cameras draw it: the field's, whose viewport is the field's
 * rectangle, so whatever lies past an edge is cut off there, and the
 * deck's, over the whole canvas, which draws the frame and the deck alone,
 * so they stay still as the field shakes.
 */
export class BeltScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Objects and state owned by the scene once `create()` has run. */
  private runtime: BeltRuntime | null = null;
  /** Where the ship is drawn and how far it is turned, written each frame. */
  private readonly drawnShip: Drawn = { x: 0, y: 0, angle: 0 };

  constructor(
    private readonly options: BeltSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("belt-scene");
    super(key);
    this.key = key;
  }

  /**
   * Every game object the field's layers have held, in them or, hidden, out
   * of them; none before the scene is created.
   */
  get layeredObjects(): ReadonlySet<GameObjects.GameObject> {
    return this.runtime?.built.layered ?? EMPTY_LAYERED;
  }

  /**
   * What the scene draws and sounds with, each made once, as it is created.
   *
   * @throws {Error} Before the scene is created.
   */
  get kit(): BeltKit {
    return this.requireRuntime().built.kit;
  }

  /**
   * Measures, bakes the atlases, builds the field in its layers, back to front,
   * sets the cameras up and starts listening.
   */
  create(): void {
    const painted = this.options.palette();
    const measured = this.measureLayout();
    const scale = bakedScale(measured.metrics);
    const fine = isFine(measured.metrics);
    const deckBaked = this.bakeAtlases(
      measured.metrics,
      painted,
      scale,
      fine,
      0,
    );
    const steering = new Steering(
      measured.metrics,
      measured.deckParts,
      measured.board,
    );
    const built = createBeltKit(this, this.options.sound(), this.options);
    const frame = this.options.frame();
    const context: PaintContext = {
      field: frame.field,
      alpha: frame.alpha,
      shipDrawn: shipAt(frame.field, frame.alpha, this.drawnShip),
      seed: frame.seed,
      constellation: frame.constellation,
      place: frame.place,
      endsSector: frame.endsSector,
      deck: measured.deckParts,
      steering,
      metrics: measured.metrics,
      palette: painted,
      font: this.options.font(),
      zoom: measured.metrics.unit / scale.unit,
      now: 0,
      motion: this.options.motion(),
    };
    const runtime: BeltRuntime = {
      built,
      steering,
      context,
      measured,
      baked: scale,
      bakedFine: fine,
      deckBaked,
      painted,
      shownField: frame.field,
      played: 0,
      firstFrameDrawn: false,
    };
    this.runtime = runtime;
    this.startField(runtime, frame.field);
    // The game outlives the scene, so a scene built after another adds none.
    this.input.addPointer(
      Math.max(0, MOST_FINGERS - this.input.manager.pointersTotal),
    );
    this.layOut(runtime);
    this.listen(runtime);
    onFirstFrame(this, () => {
      runtime.firstFrameDrawn = true;
      this.surroundings.ready();
    });
  }

  /**
   * Hands the shell the time the frame took and the steering, then plays
   * what happened on the field since the last frame and what its field's
   * change says, by the view's rules, hums while the ship thrusts and
   * while a lodestone is on the field, holds the beds, each as the
   * player's switches say, and draws the field as it now stands.
   *
   * It allocates nothing of its own but on a new layout, a new palette, a
   * new font or a new wave; Phaser makes a buffer source for each sound it
   * plays, as Web Audio starts each only once, and a drawing context for
   * each label of points it stamps.
   */
  override update(time: number, delta: number): void {
    const state = this.requireRuntime();
    const { built, context, steering } = state;
    // The flourishes' time, which runs with the page's but for a moment
    // slowed, as a sector's last rock goes.
    context.now = built.flourishPlayer.clock.at(time);
    let moved = this.fit(state);
    this.options.tick(delta, steering.read());
    built.audio.follow(this.options.sound());
    const frame = this.options.frame();
    const palette = this.options.palette();
    context.motion = this.options.motion();
    // The tick may have started a wave on a field of a new shape.
    moved = this.fit(state) || moved;
    // The atlas is held to the field as this frame draws it, not as it was
    // laid out on the way, as a turned screen's is before the field takes
    // its new shape.
    if (palette !== state.painted || (moved && !this.isBakedForLayout(state))) {
      state.painted = palette;
      this.rebake(state);
    }
    if (frame.field !== state.shownField) this.startField(state, frame.field);
    this.stage(state, frame);
    context.place = frame.place;
    context.endsSector = frame.endsSector;
    built.audio.hearField(frame.field, time);
    frame.events.forEachSince(state.played, this.play);
    state.played = frame.events.latest;
    built.audio.playFrame(frame.place, state.firstFrameDrawn);
    for (const painter of built.painters) painter.draw(context);
  }

  /** Returns the scene's runtime state, throwing before `create()` has run. */
  private requireRuntime(): BeltRuntime {
    if (!this.runtime) throw new Error("BeltScene has no kit before create().");
    return this.runtime;
  }

  /**
   * Plays what an event calls for, once, for `forEachSince()`, which takes
   * it each frame: tells the pod's pilot's face of it, and the faces of
   * those in tow, and the arcs a zap's arc to a rock, keeps its sound to
   * play with the frame's others, and plays its flourishes where motion is
   * welcome, and where it isn't what of them stays still: its points, and
   * its still mark, a blast's ring at its reach or a ring at a dash's start
   * or round a spent Shield.
   */
  private readonly play = (event: Readonly<FieldEvent>): void => {
    const { built, context, shownField } = this.requireRuntime();
    built.kit.ship.hear(event, shownField.steps);
    built.kit.tow.hear(event, shownField.steps);
    built.kit.arcs.hear(event, context.now, shownField);
    built.audio.hearEvent(event, shownField.torus.width);
    const flourishes = flourishesOf(effectsOf(event), context.motion);
    for (const flourish of flourishes) {
      built.flourishPlayer.play(flourish, event, context);
    }
  };

  /**
   * Writes the frame, where its ship is drawn, and how the scene now lays the
   * field out and paints it, into the context the frame's flourishes play
   * from and its painters draw from.
   */
  private stage(
    state: BeltRuntime,
    { field, alpha, seed, constellation }: FieldFrame,
  ): void {
    const { context, measured } = state;
    context.field = field;
    context.alpha = alpha;
    context.shipDrawn = shipAt(field, alpha, this.drawnShip);
    context.seed = seed;
    context.constellation = constellation;
    context.deck = measured.deckParts;
    context.metrics = measured.metrics;
    context.palette = state.painted;
    context.font = this.options.font();
    context.zoom = measured.metrics.unit / state.baked.unit;
  }

  /** Lays the field out again if it moved, and returns whether it did. */
  private fit(state: BeltRuntime): boolean {
    if (!this.moved(state.measured)) return false;
    state.measured = this.measureLayout();
    this.layOut(state);
    return true;
  }

  /**
   * Returns whether the canvas, its pixel ratio, the chrome over it, the
   * board's setting or the field's size changed.
   */
  private moved(measured: MeasuredLayout): boolean {
    if (canvasChanged(this, measured.viewport)) return true;
    // Each wave brings a torus of its own, of the same size or not.
    const { torus } = this.options.frame().field;
    return (
      measured.chrome !== this.surroundings.insets() ||
      measured.board !== this.options.board() ||
      measured.torus.width !== torus.width ||
      measured.torus.height !== torus.height
    );
  }

  /** Works out where the field and the deck lie on the canvas as it now is. */
  private measureLayout(): MeasuredLayout {
    const chrome = this.surroundings.insets();
    const board = this.options.board();
    const torus = this.options.frame().field.torus;
    const viewport = viewportOf(this, chrome);
    const metrics = fieldMetrics(viewport, board, torus);
    const deck = deckLayout(viewport, board, torus);
    const deckParts = deck && deckOf(deck, board, viewport.pixelRatio);
    const layout: FieldLayout = { viewport, torus, metrics, deck };
    return { viewport, chrome, board, torus, metrics, deckParts, layout };
  }

  /**
   * Returns whether the field's atlas was baked at the scale the field is laid
   * out at: the same whole device pixels to a unit, at the same pixel ratio,
   * and the rocks with their fine marks only where the field keeps them.
   */
  private isBakedForLayout(state: BeltRuntime): boolean {
    const { metrics } = state.measured;
    const scale = bakedScale(metrics);
    return (
      scale.unit === state.baked.unit &&
      scale.pixelRatio === state.baked.pixelRatio &&
      isFine(metrics) === state.bakedFine
    );
  }

  /**
   * Points the field's camera at the field as measured, hands the steering
   * the layout, and tells the shell how the field and the deck lie.
   */
  private layOut(state: BeltRuntime): void {
    const { measured } = state;
    state.built.kit.fieldCamera.fit(measured.metrics);
    this.lightRocks(state);
    state.steering.measure(
      measured.metrics,
      measured.deckParts,
      measured.board,
    );
    this.options.onLayout(measured.layout);
  }

  /**
   * Bakes the field's atlas and the rocks' at a scale, in a palette, and
   * the deck's on a new pixel ratio, hands the shell what returns How to
   * play's pictures on the first ask, and returns the deck pixel ratio baked.
   */
  private bakeAtlases(
    metrics: FieldMetrics,
    palette: BeltPalette,
    scale: ArtScale,
    fine: boolean,
    deckBaked: number,
  ): number {
    bakeBeltAtlas(this, palette, scale, fine);
    let nextDeckBaked = deckBaked;
    if (nextDeckBaked !== metrics.pixelRatio) {
      nextDeckBaked = metrics.pixelRatio;
      bakeDeckAtlas(this, nextDeckBaked);
    }
    const fieldPictures = picturesWhenAsked(this, ATLAS, PICTURE_FRAMES);
    let pictures: Pictures | null = null;
    this.options.onPictures(
      () =>
        (pictures ??= {
          ...fieldPictures(),
          rocks: rockPictures(palette, scale, fine),
        }),
    );
    return nextDeckBaked;
  }

  /** Lights the rocks with the palette's light, far off over the field. */
  private lightRocks(state: BeltRuntime): void {
    const light = state.painted.rockLight;
    const { x, y, z, radius } = farLight(state.measured.metrics, light);
    this.lights.ambientColor.set(light.ambient, light.ambient, light.ambient);
    const { sun } = state.built;
    sun.x = x;
    sun.y = y;
    sun.z = z;
    sun.radius = radius;
    sun.intensity = light.intensity;
  }

  /** Bakes the atlases again, and has every image take up its frame anew. */
  private rebake(state: BeltRuntime): void {
    const { metrics } = state.measured;
    const scale = bakedScale(metrics);
    const fine = isFine(metrics);
    state.baked = scale;
    state.bakedFine = fine;
    state.deckBaked = this.bakeAtlases(
      metrics,
      state.painted,
      scale,
      fine,
      state.deckBaked,
    );
    this.lightRocks(state);
    retakeFrames(this, ATLAS);
    retakeFrames(this, DECK_ATLAS);
    retakeFrames(this, ROCK_ATLAS);
  }

  /**
   * Starts drawing a new field, from its first event, stopping what the
   * last one set off, and making the images it needs that the last didn't.
   */
  private startField(state: BeltRuntime, field: FieldView): void {
    state.shownField = field;
    state.played = 0;
    for (const painter of state.built.painters) painter.start?.(field);
    state.built.flourishPlayer.start();
  }

  /**
   * Turns the keys, the mouse and the fingers into steering, and keys into
   * commands, and lets go of every key and finger as the player looks away,
   * so none sticks.
   */
  private listen(state: BeltRuntime): void {
    const { steering } = state;
    this.input.keyboard?.addCapture(CAPTURED_KEYS);
    onKeyDown(this, (event) => {
      this.press(steering, event);
    });
    onKeyUp(this, (event) => {
      steering.release(event.code);
    });
    this.input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
      if (steering.pointerDown(pointer)) this.options.command("go");
    });
    this.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
      steering.pointerMove(pointer);
    });
    const up = (pointer: Input.Pointer): void => {
      steering.pointerUp(pointer);
    };
    this.input.on(Input.Events.POINTER_UP, up);
    this.input.on(Input.Events.POINTER_UP_OUTSIDE, up);
    onPlayerAway(this, () => {
      steering.letGo();
    });
  }

  /**
   * Holds a key that flies the ship, which goes on with a paused game too,
   * and passes on what any other key asks, once per press, leaving the
   * browser its shortcuts.
   */
  private press(steering: Steering, event: KeyboardEvent): void {
    if (isShortcut(event)) return;
    if (steering.press(event.code)) {
      if (!event.repeat) this.options.command("go");
      return;
    }
    if (event.repeat) return;
    const command = commandOfKey(event.code);
    if (command) this.options.command(command);
  }
}

/** Returns what builds an Asteroid Breaker scene, for the canvas to show. */
export function makeBeltScene(
  options: BeltSceneOptions,
): (surroundings: SceneSurroundings) => BeltScene {
  return (surroundings) => new BeltScene(options, surroundings);
}
